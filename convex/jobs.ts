import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const createGenerateJobs = mutation({
  args: {
    userId: v.string(),
    projectId: v.string(),
    conceptIds: v.array(v.string()),
    quality: v.union(v.literal("medium"), v.literal("high")),
    idempotencyKey: v.string()
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const project = await ctx.db.get(args.projectId as any);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found");
    }

    const existing = await ctx.db
      .query("idempotencyKeys")
      .withIndex("by_user_operation_key", (q) =>
        q.eq("userId", args.userId).eq("operation", "generate").eq("key", args.idempotencyKey)
      )
      .first();

    if (existing) {
      const parsed = JSON.parse(existing.payload) as { jobIds: string[]; acceptedConceptIds: string[] };
      return parsed;
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .first();

    if (!user) {
      throw new Error("User not found");
    }

    if (user.monthlyCredits < args.conceptIds.length) {
      throw new Error("Insufficient credits");
    }

    const acceptedConceptIds: string[] = [];
    const jobIds: string[] = [];

    for (const conceptId of args.conceptIds) {
      const concept = await ctx.db
        .query("conceptSpecs")
        .withIndex("by_project_concept", (q) => q.eq("projectId", project._id).eq("conceptId", conceptId))
        .first();

      if (!concept) {
        continue;
      }

      const jobId = await ctx.db.insert("jobs", {
        userId: args.userId,
        projectId: project._id,
        conceptId,
        quality: args.quality,
        state: "queued",
        attempts: 0,
        idempotencyKey: args.idempotencyKey,
        createdAt: now,
        updatedAt: now
      });

      jobIds.push(String(jobId));
      acceptedConceptIds.push(conceptId);
    }

    if (jobIds.length === 0) {
      throw new Error("No valid concept IDs provided");
    }

    await ctx.db.patch(user._id, {
      monthlyCredits: user.monthlyCredits - jobIds.length,
      updatedAt: now
    });

    for (let i = 0; i < jobIds.length; i += 1) {
      await ctx.db.insert("creditLedger", {
        userId: args.userId,
        eventType: "generate",
        delta: -1,
        projectId: project._id,
        createdAt: now
      });
    }

    const responsePayload = { jobIds, acceptedConceptIds };

    await ctx.db.insert("idempotencyKeys", {
      userId: args.userId,
      operation: "generate",
      key: args.idempotencyKey,
      payload: JSON.stringify(responsePayload),
      createdAt: now
    });

    await ctx.db.patch(project._id, {
      status: "generating",
      updatedAt: now
    });

    return responsePayload;
  }
});

export const getJob = query({
  args: {
    userId: v.string(),
    jobId: v.string()
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId as any);
    if (!job || job.userId !== args.userId) {
      return null;
    }

    let variant = null;
    if (job.variantId) {
      variant = await ctx.db.get(job.variantId);
    }

    const concept = await ctx.db
      .query("conceptSpecs")
      .withIndex("by_project_concept", (q) => q.eq("projectId", job.projectId).eq("conceptId", job.conceptId))
      .first();

    return {
      jobId: String(job._id),
      projectId: String(job.projectId),
      conceptId: job.conceptId,
      conceptOverlayText: concept?.overlayText ?? null,
      status: job.state,
      progress: job.state === "queued" ? 0.1 : job.state === "processing" ? 0.5 : job.state === "completed" ? 1 : 0,
      errorCode: job.errorCode,
      variants: variant ? [variant] : []
    };
  }
});

export const markProcessing = mutation({
  args: {
    jobId: v.string(),
    userId: v.string()
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId as any);
    if (!job || job.userId !== args.userId) {
      throw new Error("Job not found");
    }

    await ctx.db.patch(job._id, {
      state: "processing",
      attempts: job.attempts + 1,
      updatedAt: Date.now()
    });
  }
});

export const markCompleted = mutation({
  args: {
    jobId: v.string(),
    userId: v.string(),
    variant: v.object({
      projectId: v.string(),
      conceptId: v.string(),
      r2Key: v.string(),
      width: v.number(),
      height: v.number(),
      score: v.object({
        readability: v.number(),
        contrast: v.number(),
        subjectFocus: v.number(),
        hookStrength: v.number(),
        overall: v.number()
      }),
      promptSnapshot: v.string()
    })
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const job = await ctx.db.get(args.jobId as any);
    if (!job || job.userId !== args.userId) {
      throw new Error("Job not found");
    }

    const project = await ctx.db.get(args.variant.projectId as any);
    if (!project) {
      throw new Error("Project not found");
    }

    const variantId = await ctx.db.insert("variants", {
      projectId: project._id,
      conceptId: args.variant.conceptId,
      r2Key: args.variant.r2Key,
      width: args.variant.width,
      height: args.variant.height,
      score: args.variant.score,
      promptSnapshot: args.variant.promptSnapshot,
      createdAt: now
    });

    await ctx.db.patch(job._id, {
      state: "completed",
      variantId,
      updatedAt: now
    });

    await ctx.db.patch(project._id, {
      status: "generated",
      variantCount: (project.variantCount ?? 0) + 1,
      latestVariantKey: args.variant.r2Key,
      updatedAt: now
    });
  }
});

export const markFailed = mutation({
  args: {
    jobId: v.string(),
    userId: v.string(),
    errorCode: v.string()
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId as any);
    if (!job || job.userId !== args.userId) {
      throw new Error("Job not found");
    }

    await ctx.db.patch(job._id, {
      state: "failed",
      errorCode: args.errorCode,
      updatedAt: Date.now()
    });
  }
});
