import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const DEFAULT_MONTHLY_CREDITS = 200;
const THIRTY_DAYS_MS = 1000 * 60 * 60 * 24 * 30;

async function getUserByIdOrThrow(ctx: any, userId: string) {
  const now = Date.now();
  const user = await ctx.db
    .query("users")
    .withIndex("by_user_id", (q: any) => q.eq("userId", userId))
    .first();

  if (!user) {
    const newId = await ctx.db.insert("users", {
      userId,
      monthlyCredits: DEFAULT_MONTHLY_CREDITS,
      creditsResetAt: now + THIRTY_DAYS_MS,
      createdAt: now,
      updatedAt: now
    });
    return (await ctx.db.get(newId))!;
  }

  if (user.creditsResetAt <= now) {
    await ctx.db.patch(user._id, {
      monthlyCredits: DEFAULT_MONTHLY_CREDITS,
      creditsResetAt: now + THIRTY_DAYS_MS,
      updatedAt: now
    });
    return (await ctx.db.get(user._id))!;
  }

  return user;
}

export const createFromAnalysis = mutation({
  args: {
    userId: v.string(),
    youtubeUrl: v.string(),
    format: v.union(v.literal("16:9"), v.literal("9:16")),
    videoContext: v.object({
      videoId: v.string(),
      title: v.string(),
      description: v.string(),
      tags: v.array(v.string()),
      channelName: v.string(),
      topComments: v.array(v.string()),
      transcriptSource: v.union(v.literal("none"), v.literal("upload"), v.literal("pasted")),
      transcriptConfidence: v.number()
    }),
    analysisBrief: v.object({
      topic: v.string(),
      audience: v.string(),
      hooks: v.array(v.string()),
      emotionalAngles: v.array(v.string()),
      styleDirection: v.string(),
      forbiddenTerms: v.array(v.string())
    }),
    conceptSpecs: v.array(
      v.object({
        id: v.string(),
        overlayText: v.string(),
        compositionNotes: v.string(),
        palette: v.string(),
        typographyHint: v.string(),
        negativePrompt: v.string()
      })
    )
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const user = await getUserByIdOrThrow(ctx, args.userId);

    if (user.monthlyCredits < 1) {
      throw new Error("Insufficient credits to analyze video");
    }

    const projectId = await ctx.db.insert("projects", {
      userId: args.userId,
      youtubeUrl: args.youtubeUrl,
      format: args.format,
      status: "analyzed",
      projectTitle: args.videoContext.title,
      channelName: args.videoContext.channelName,
      variantCount: 0,
      finalCount: 0,
      createdAt: now,
      updatedAt: now
    });

    await ctx.db.insert("videoContexts", {
      projectId,
      ...args.videoContext,
      createdAt: now
    });

    await ctx.db.insert("analysisBriefs", {
      projectId,
      ...args.analysisBrief,
      createdAt: now
    });

    for (const concept of args.conceptSpecs) {
      await ctx.db.insert("conceptSpecs", {
        projectId,
        conceptId: concept.id,
        overlayText: concept.overlayText,
        compositionNotes: concept.compositionNotes,
        palette: concept.palette,
        typographyHint: concept.typographyHint,
        negativePrompt: concept.negativePrompt,
        createdAt: now
      });
    }

    await ctx.db.patch(user._id, {
      monthlyCredits: user.monthlyCredits - 1,
      updatedAt: now
    });

    await ctx.db.insert("creditLedger", {
      userId: args.userId,
      eventType: "analyze",
      delta: -1,
      projectId,
      createdAt: now
    });

    return {
      projectId,
      creditsRemaining: user.monthlyCredits - 1
    };
  }
});

export const getProjectForUser = query({
  args: {
    userId: v.string(),
    projectId: v.string()
  },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.projectId as any);
    if (!project || project.userId !== args.userId) {
      return null;
    }

    const [videoContext, analysisBrief, concepts, jobs, variants, finalAssets] = await Promise.all([
      ctx.db.query("videoContexts").withIndex("by_project", (q) => q.eq("projectId", project._id)).first(),
      ctx.db.query("analysisBriefs").withIndex("by_project", (q) => q.eq("projectId", project._id)).first(),
      ctx.db.query("conceptSpecs").withIndex("by_project", (q) => q.eq("projectId", project._id)).collect(),
      ctx.db.query("jobs").withIndex("by_project", (q) => q.eq("projectId", project._id)).collect(),
      ctx.db.query("variants").withIndex("by_project", (q) => q.eq("projectId", project._id)).collect(),
      ctx.db.query("finalAssets").withIndex("by_project", (q) => q.eq("projectId", project._id)).collect()
    ]);

    return {
      ...project,
      videoContext,
      analysisBrief,
      concepts,
      jobs,
      variants,
      finalAssets
    };
  }
});

export const getProjectConceptForWorker = query({
  args: {
    userId: v.string(),
    projectId: v.string(),
    conceptId: v.string()
  },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.projectId as any);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found");
    }

    const analysisBrief = await ctx.db
      .query("analysisBriefs")
      .withIndex("by_project", (q) => q.eq("projectId", project._id))
      .first();

    const concept = await ctx.db
      .query("conceptSpecs")
      .withIndex("by_project_concept", (q) => q.eq("projectId", project._id).eq("conceptId", args.conceptId))
      .first();

    if (!analysisBrief || !concept) {
      throw new Error("Analysis data missing");
    }

    return {
      projectId: String(project._id),
      format: project.format,
      analysisBrief,
      concept: {
        id: concept.conceptId,
        overlayText: concept.overlayText,
        compositionNotes: concept.compositionNotes,
        palette: concept.palette,
        typographyHint: concept.typographyHint,
        negativePrompt: concept.negativePrompt
      }
    };
  }
});

export const getVariantForFinalize = query({
  args: {
    userId: v.string(),
    projectId: v.string(),
    variantId: v.string()
  },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.projectId as any);
    if (!project || project.userId !== args.userId) {
      return null;
    }

    const variant = await ctx.db.get(args.variantId as any);
    if (!variant || variant.projectId !== project._id) {
      return null;
    }

    return {
      projectId: String(project._id),
      format: project.format,
      variant: {
        _id: String(variant._id),
        r2Key: variant.r2Key,
        promptSnapshot: variant.promptSnapshot
      }
    };
  }
});

export const registerFinalAsset = mutation({
  args: {
    userId: v.string(),
    projectId: v.string(),
    variantId: v.string(),
    r2Key: v.string(),
    edits: v.object({
      text: v.optional(v.string()),
      textColor: v.optional(v.string()),
      textSize: v.optional(v.number()),
      x: v.optional(v.number()),
      y: v.optional(v.number()),
      shadow: v.optional(v.boolean()),
      stroke: v.optional(v.boolean())
    }),
    idempotencyKey: v.string()
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const project = await ctx.db.get(args.projectId as any);

    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found");
    }

    const variant = await ctx.db.get(args.variantId as any);
    if (!variant || variant.projectId !== project._id) {
      throw new Error("Variant not found");
    }

    const existing = await ctx.db
      .query("idempotencyKeys")
      .withIndex("by_user_operation_key", (q) =>
        q.eq("userId", args.userId).eq("operation", "finalize").eq("key", args.idempotencyKey)
      )
      .first();

    if (existing) {
      const parsed = JSON.parse(existing.payload) as { finalAssetId: string; r2Key: string };
      return parsed;
    }

    const finalAssetId = await ctx.db.insert("finalAssets", {
      projectId: project._id,
      variantId: variant._id,
      r2Key: args.r2Key,
      edits: args.edits,
      createdAt: now
    });

    await ctx.db.patch(project._id, {
      selectedVariantId: variant._id,
      status: "finalized",
      finalCount: (project.finalCount ?? 0) + 1,
      latestFinalKey: args.r2Key,
      updatedAt: now
    });

    await ctx.db.insert("idempotencyKeys", {
      userId: args.userId,
      operation: "finalize",
      key: args.idempotencyKey,
      payload: JSON.stringify({ finalAssetId, r2Key: args.r2Key }),
      createdAt: now
    });

    return { finalAssetId, r2Key: args.r2Key };
  }
});

export const listProjectsForUser = query({
  args: {
    userId: v.string(),
    limit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const limit = Math.max(1, Math.min(args.limit ?? 25, 100));
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_user_updated", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(limit);

    return Promise.all(
      projects.map(async (project) => {
        const needsFallback =
          !project.projectTitle ||
          !project.channelName ||
          project.variantCount === undefined ||
          project.finalCount === undefined;

        let fallbackTitle: string | undefined;
        let fallbackChannelName: string | undefined;
        let fallbackVariantCount: number | undefined;
        let fallbackFinalCount: number | undefined;
        let fallbackLatestVariantKey: string | undefined;
        let fallbackLatestFinalKey: string | undefined;

        if (needsFallback) {
          const [videoContext, variants, finalAssets] = await Promise.all([
            ctx.db.query("videoContexts").withIndex("by_project", (q) => q.eq("projectId", project._id)).first(),
            ctx.db.query("variants").withIndex("by_project", (q) => q.eq("projectId", project._id)).collect(),
            ctx.db.query("finalAssets").withIndex("by_project", (q) => q.eq("projectId", project._id)).collect()
          ]);

          const latestVariant = [...variants].sort((a, b) => b.createdAt - a.createdAt)[0];
          const latestFinalAsset = [...finalAssets].sort((a, b) => b.createdAt - a.createdAt)[0];

          fallbackTitle = videoContext?.title;
          fallbackChannelName = videoContext?.channelName;
          fallbackVariantCount = variants.length;
          fallbackFinalCount = finalAssets.length;
          fallbackLatestVariantKey = latestVariant?.r2Key;
          fallbackLatestFinalKey = latestFinalAsset?.r2Key;
        }

        return {
          _id: String(project._id),
          youtubeUrl: project.youtubeUrl,
          format: project.format,
          status: project.status,
          updatedAt: project.updatedAt,
          createdAt: project.createdAt,
          title: project.projectTitle ?? fallbackTitle ?? "Untitled Project",
          channelName: project.channelName ?? fallbackChannelName ?? "",
          variantCount: project.variantCount ?? fallbackVariantCount ?? 0,
          finalCount: project.finalCount ?? fallbackFinalCount ?? 0,
          latestVariantKey: project.latestVariantKey ?? fallbackLatestVariantKey ?? null,
          latestFinalKey: project.latestFinalKey ?? fallbackLatestFinalKey ?? null
        };
      })
    );
  }
});

export const duplicateProjectForUser = mutation({
  args: {
    userId: v.string(),
    projectId: v.string()
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const sourceProject = await ctx.db.get(args.projectId as any);

    if (!sourceProject || sourceProject.userId !== args.userId) {
      throw new Error("Project not found");
    }

    const [videoContext, analysisBrief, concepts] = await Promise.all([
      ctx.db.query("videoContexts").withIndex("by_project", (q) => q.eq("projectId", sourceProject._id)).first(),
      ctx.db.query("analysisBriefs").withIndex("by_project", (q) => q.eq("projectId", sourceProject._id)).first(),
      ctx.db.query("conceptSpecs").withIndex("by_project", (q) => q.eq("projectId", sourceProject._id)).collect()
    ]);

    if (!videoContext || !analysisBrief || concepts.length === 0) {
      throw new Error("Source project missing analysis data");
    }

    const newProjectId = await ctx.db.insert("projects", {
      userId: sourceProject.userId,
      youtubeUrl: sourceProject.youtubeUrl,
      format: sourceProject.format,
      status: "analyzed",
      projectTitle: sourceProject.projectTitle ?? videoContext.title,
      channelName: sourceProject.channelName ?? videoContext.channelName,
      variantCount: 0,
      finalCount: 0,
      createdAt: now,
      updatedAt: now
    });

    await ctx.db.insert("videoContexts", {
      projectId: newProjectId,
      videoId: videoContext.videoId,
      title: videoContext.title,
      description: videoContext.description,
      tags: videoContext.tags,
      channelName: videoContext.channelName,
      topComments: videoContext.topComments,
      transcriptSource: videoContext.transcriptSource,
      transcriptConfidence: videoContext.transcriptConfidence,
      createdAt: now
    });

    await ctx.db.insert("analysisBriefs", {
      projectId: newProjectId,
      topic: analysisBrief.topic,
      audience: analysisBrief.audience,
      hooks: analysisBrief.hooks,
      emotionalAngles: analysisBrief.emotionalAngles,
      styleDirection: analysisBrief.styleDirection,
      forbiddenTerms: analysisBrief.forbiddenTerms,
      createdAt: now
    });

    for (const concept of concepts) {
      await ctx.db.insert("conceptSpecs", {
        projectId: newProjectId,
        conceptId: concept.conceptId,
        overlayText: concept.overlayText,
        compositionNotes: concept.compositionNotes,
        palette: concept.palette,
        typographyHint: concept.typographyHint,
        negativePrompt: concept.negativePrompt,
        createdAt: now
      });
    }

    return { projectId: String(newProjectId) };
  }
});
