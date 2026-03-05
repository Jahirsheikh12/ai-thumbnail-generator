import { nanoid } from "nanoid";
import type { BrandKit, GenerationQuality, ThumbnailFormat, VariantScore } from "@thumbnail/shared";

const DEFAULT_MONTHLY_CREDITS = 200;
const THIRTY_DAYS_MS = 1000 * 60 * 60 * 24 * 30;

type DemoUser = {
  _id: string;
  userId: string;
  email?: string;
  monthlyCredits: number;
  creditsResetAt: number;
  createdAt: number;
  updatedAt: number;
};

type DemoBrandKitRecord = BrandKit & {
  _id: string;
  userId: string;
  createdAt: number;
  updatedAt: number;
};

type DemoProject = {
  _id: string;
  userId: string;
  youtubeUrl: string;
  format: ThumbnailFormat;
  status: string;
  projectTitle?: string;
  channelName?: string;
  variantCount: number;
  finalCount: number;
  latestVariantKey?: string;
  latestFinalKey?: string;
  selectedVariantId?: string;
  createdAt: number;
  updatedAt: number;
};

type DemoVideoContext = {
  _id: string;
  projectId: string;
  videoId: string;
  title: string;
  description: string;
  tags: string[];
  channelName: string;
  topComments: string[];
  transcriptSource: "none" | "upload" | "pasted";
  transcriptConfidence: number;
  createdAt: number;
};

type DemoAnalysisBrief = {
  _id: string;
  projectId: string;
  topic: string;
  audience: string;
  hooks: string[];
  emotionalAngles: string[];
  styleDirection: string;
  forbiddenTerms: string[];
  createdAt: number;
};

type DemoConceptSpec = {
  _id: string;
  projectId: string;
  conceptId: string;
  overlayText: string;
  compositionNotes: string;
  palette: string;
  typographyHint: string;
  negativePrompt: string;
  createdAt: number;
};

type DemoJob = {
  _id: string;
  userId: string;
  projectId: string;
  conceptId: string;
  quality: GenerationQuality;
  state: "queued" | "processing" | "completed" | "failed";
  attempts: number;
  errorCode?: string;
  idempotencyKey?: string;
  variantId?: string;
  createdAt: number;
  updatedAt: number;
};

type DemoVariant = {
  _id: string;
  projectId: string;
  conceptId: string;
  r2Key: string;
  width: number;
  height: number;
  score: VariantScore;
  promptSnapshot: string;
  createdAt: number;
};

type DemoFinalAsset = {
  _id: string;
  projectId: string;
  variantId: string;
  r2Key: string;
  edits: {
    text?: string;
    textColor?: string;
    textSize?: number;
    x?: number;
    y?: number;
    shadow?: boolean;
    stroke?: boolean;
  };
  createdAt: number;
};

type DemoIdempotencyKey = {
  _id: string;
  userId: string;
  operation: string;
  key: string;
  payload: string;
  createdAt: number;
};

type DemoAsset = {
  key: string;
  buffer: Buffer;
  contentType: string;
  createdAt: number;
};

type DemoStore = {
  users: Map<string, DemoUser>;
  brandKits: Map<string, DemoBrandKitRecord>;
  projects: Map<string, DemoProject>;
  videoContexts: Map<string, DemoVideoContext>;
  analysisBriefs: Map<string, DemoAnalysisBrief>;
  conceptSpecs: Map<string, DemoConceptSpec>;
  jobs: Map<string, DemoJob>;
  variants: Map<string, DemoVariant>;
  finalAssets: Map<string, DemoFinalAsset>;
  idempotencyKeys: Map<string, DemoIdempotencyKey>;
  assets: Map<string, DemoAsset>;
};

function createStore(): DemoStore {
  return {
    users: new Map(),
    brandKits: new Map(),
    projects: new Map(),
    videoContexts: new Map(),
    analysisBriefs: new Map(),
    conceptSpecs: new Map(),
    jobs: new Map(),
    variants: new Map(),
    finalAssets: new Map(),
    idempotencyKeys: new Map(),
    assets: new Map()
  };
}

function getStore() {
  const state = globalThis as typeof globalThis & {
    __thumbnailDemoStore?: DemoStore;
  };

  if (!state.__thumbnailDemoStore) {
    state.__thumbnailDemoStore = createStore();
  }

  return state.__thumbnailDemoStore;
}

function now() {
  return Date.now();
}

function createId(prefix: string) {
  return `${prefix}_${nanoid(10)}`;
}

function getOperationKey(userId: string, operation: string, key: string) {
  return `${userId}:${operation}:${key}`;
}

function resetCreditsIfNeeded(user: DemoUser) {
  if (user.creditsResetAt > now()) {
    return user;
  }

  const updated = {
    ...user,
    monthlyCredits: DEFAULT_MONTHLY_CREDITS,
    creditsResetAt: now() + THIRTY_DAYS_MS,
    updatedAt: now()
  };

  getStore().users.set(user.userId, updated);
  return updated;
}

function ensureUserRecord(userId: string, email?: string | null) {
  const store = getStore();
  const existing = store.users.get(userId);

  if (!existing) {
    const created: DemoUser = {
      _id: createId("user"),
      userId,
      email: email ?? undefined,
      monthlyCredits: DEFAULT_MONTHLY_CREDITS,
      creditsResetAt: now() + THIRTY_DAYS_MS,
      createdAt: now(),
      updatedAt: now()
    };
    store.users.set(userId, created);
    return created;
  }

  const refreshed = resetCreditsIfNeeded(existing);
  if (email && refreshed.email !== email) {
    const updated = {
      ...refreshed,
      email,
      updatedAt: now()
    };
    store.users.set(userId, updated);
    return updated;
  }

  return refreshed;
}

function findProjectOrThrow(userId: string, projectId: string) {
  const project = getStore().projects.get(projectId);
  if (!project || project.userId !== userId) {
    throw new Error("Project not found");
  }
  return project;
}

function findVariantOrNull(projectId: string, variantId: string) {
  const variant = getStore().variants.get(variantId);
  if (!variant || variant.projectId !== projectId) {
    return null;
  }
  return variant;
}

function findIdempotency(userId: string, operation: string, key: string) {
  return getStore().idempotencyKeys.get(getOperationKey(userId, operation, key));
}

function saveIdempotency(userId: string, operation: string, key: string, payload: unknown) {
  const record: DemoIdempotencyKey = {
    _id: createId("idem"),
    userId,
    operation,
    key,
    payload: JSON.stringify(payload),
    createdAt: now()
  };
  getStore().idempotencyKeys.set(getOperationKey(userId, operation, key), record);
}

function listByProjectId<T extends { projectId: string }>(records: Iterable<T>, projectId: string) {
  return Array.from(records).filter((record) => record.projectId === projectId);
}

function sortByCreatedAtDesc<T extends { createdAt: number }>(items: T[]) {
  return [...items].sort((a, b) => b.createdAt - a.createdAt);
}

export function putDemoAsset(key: string, buffer: Buffer, contentType: string) {
  getStore().assets.set(key, {
    key,
    buffer,
    contentType,
    createdAt: now()
  });
}

export function getDemoAsset(key: string) {
  return getStore().assets.get(key) ?? null;
}

export async function runDemoMutation<T = unknown>(name: string, args: Record<string, unknown>) {
  const store = getStore();

  switch (name) {
    case "users:ensureUser": {
      const user = ensureUserRecord(String(args.userId), (args.email as string | null | undefined) ?? undefined);
      return {
        userId: user.userId,
        monthlyCredits: user.monthlyCredits,
        creditsResetAt: user.creditsResetAt
      } as T;
    }

    case "users:upsertBrandKit": {
      const userId = String(args.userId);
      const existing = store.brandKits.get(userId);
      const next: DemoBrandKitRecord = {
        _id: existing?._id ?? createId("brandkit"),
        userId,
        name: String(args.name),
        allowedColors: (args.allowedColors as string[]) ?? [],
        defaultTextColor: String(args.defaultTextColor),
        defaultTextSize: Number(args.defaultTextSize),
        safeArea: args.safeArea as BrandKit["safeArea"],
        lockToPalette: Boolean(args.lockToPalette),
        createdAt: existing?.createdAt ?? now(),
        updatedAt: now()
      };
      store.brandKits.set(userId, next);
      return { brandKitId: next._id } as T;
    }

    case "projects:createFromAnalysis": {
      const user = ensureUserRecord(String(args.userId));
      if (user.monthlyCredits < 1) {
        throw new Error("Insufficient credits to analyze video");
      }

      const createdAt = now();
      const projectId = createId("project");
      const videoContext = args.videoContext as Omit<DemoVideoContext, "_id" | "projectId" | "createdAt">;
      const analysisBrief = args.analysisBrief as Omit<DemoAnalysisBrief, "_id" | "projectId" | "createdAt">;
      const conceptSpecs =
        (args.conceptSpecs as Array<{
          id: string;
          overlayText: string;
          compositionNotes: string;
          palette: string;
          typographyHint: string;
          negativePrompt: string;
        }>) ?? [];

      const project: DemoProject = {
        _id: projectId,
        userId: String(args.userId),
        youtubeUrl: String(args.youtubeUrl),
        format: args.format as ThumbnailFormat,
        status: "analyzed",
        projectTitle: videoContext.title,
        channelName: videoContext.channelName,
        variantCount: 0,
        finalCount: 0,
        createdAt,
        updatedAt: createdAt
      };
      store.projects.set(projectId, project);

      store.videoContexts.set(projectId, {
        _id: createId("videocontext"),
        projectId,
        ...videoContext,
        createdAt
      });

      store.analysisBriefs.set(projectId, {
        _id: createId("analysis"),
        projectId,
        ...analysisBrief,
        createdAt
      });

      for (const concept of conceptSpecs) {
        const record: DemoConceptSpec = {
          _id: createId("concept"),
          projectId,
          conceptId: concept.id,
          overlayText: concept.overlayText,
          compositionNotes: concept.compositionNotes,
          palette: concept.palette,
          typographyHint: concept.typographyHint,
          negativePrompt: concept.negativePrompt,
          createdAt
        };
        store.conceptSpecs.set(record._id, record);
      }

      store.users.set(user.userId, {
        ...user,
        monthlyCredits: user.monthlyCredits - 1,
        updatedAt: createdAt
      });

      return {
        projectId,
        creditsRemaining: user.monthlyCredits - 1
      } as T;
    }

    case "jobs:createGenerateJobs": {
      const project = findProjectOrThrow(String(args.userId), String(args.projectId));
      const idempotencyKey = String(args.idempotencyKey);
      const existing = findIdempotency(String(args.userId), "generate", idempotencyKey);
      if (existing) {
        return JSON.parse(existing.payload) as T;
      }

      const user = ensureUserRecord(String(args.userId));
      const conceptIds = (args.conceptIds as string[]) ?? [];
      if (user.monthlyCredits < conceptIds.length) {
        throw new Error("Insufficient credits");
      }

      const createdAt = now();
      const acceptedConceptIds: string[] = [];
      const jobIds: string[] = [];

      for (const conceptId of conceptIds) {
        const concept = Array.from(store.conceptSpecs.values()).find(
          (item) => item.projectId === project._id && item.conceptId === conceptId
        );

        if (!concept) {
          continue;
        }

        const jobId = createId("job");
        const job: DemoJob = {
          _id: jobId,
          userId: String(args.userId),
          projectId: project._id,
          conceptId,
          quality: args.quality as GenerationQuality,
          state: "queued",
          attempts: 0,
          idempotencyKey,
          createdAt,
          updatedAt: createdAt
        };

        store.jobs.set(jobId, job);
        acceptedConceptIds.push(conceptId);
        jobIds.push(jobId);
      }

      if (jobIds.length === 0) {
        throw new Error("No valid concept IDs provided");
      }

      store.users.set(user.userId, {
        ...user,
        monthlyCredits: user.monthlyCredits - jobIds.length,
        updatedAt: createdAt
      });

      const payload = { jobIds, acceptedConceptIds };
      saveIdempotency(String(args.userId), "generate", idempotencyKey, payload);

      store.projects.set(project._id, {
        ...project,
        status: "generating",
        updatedAt: createdAt
      });

      return payload as T;
    }

    case "jobs:markProcessing": {
      const job = store.jobs.get(String(args.jobId));
      if (!job || job.userId !== String(args.userId)) {
        throw new Error("Job not found");
      }
      store.jobs.set(job._id, {
        ...job,
        state: "processing",
        attempts: job.attempts + 1,
        updatedAt: now()
      });
      return undefined as T;
    }

    case "jobs:markCompleted": {
      const job = store.jobs.get(String(args.jobId));
      if (!job || job.userId !== String(args.userId)) {
        throw new Error("Job not found");
      }
      const variantInput = args.variant as {
        projectId: string;
        conceptId: string;
        r2Key: string;
        width: number;
        height: number;
        score: VariantScore;
        promptSnapshot: string;
      };
      const project = store.projects.get(variantInput.projectId);
      if (!project) {
        throw new Error("Project not found");
      }

      const createdAt = now();
      const variantId = createId("variant");
      const variant: DemoVariant = {
        _id: variantId,
        projectId: variantInput.projectId,
        conceptId: variantInput.conceptId,
        r2Key: variantInput.r2Key,
        width: variantInput.width,
        height: variantInput.height,
        score: variantInput.score,
        promptSnapshot: variantInput.promptSnapshot,
        createdAt
      };
      store.variants.set(variantId, variant);

      store.jobs.set(job._id, {
        ...job,
        state: "completed",
        variantId,
        updatedAt: createdAt,
        errorCode: undefined
      });

      store.projects.set(project._id, {
        ...project,
        status: "generated",
        variantCount: project.variantCount + 1,
        latestVariantKey: variant.r2Key,
        updatedAt: createdAt
      });

      return undefined as T;
    }

    case "jobs:markFailed": {
      const job = store.jobs.get(String(args.jobId));
      if (!job || job.userId !== String(args.userId)) {
        throw new Error("Job not found");
      }
      store.jobs.set(job._id, {
        ...job,
        state: "failed",
        errorCode: String(args.errorCode),
        updatedAt: now()
      });
      return undefined as T;
    }

    case "projects:registerFinalAsset": {
      const project = findProjectOrThrow(String(args.userId), String(args.projectId));
      const variant = findVariantOrNull(project._id, String(args.variantId));
      if (!variant) {
        throw new Error("Variant not found");
      }

      const idempotencyKey = String(args.idempotencyKey);
      const existing = findIdempotency(String(args.userId), "finalize", idempotencyKey);
      if (existing) {
        return JSON.parse(existing.payload) as T;
      }

      const assetId = createId("final");
      const record: DemoFinalAsset = {
        _id: assetId,
        projectId: project._id,
        variantId: variant._id,
        r2Key: String(args.r2Key),
        edits: args.edits as DemoFinalAsset["edits"],
        createdAt: now()
      };
      store.finalAssets.set(assetId, record);

      store.projects.set(project._id, {
        ...project,
        selectedVariantId: variant._id,
        status: "finalized",
        finalCount: project.finalCount + 1,
        latestFinalKey: record.r2Key,
        updatedAt: now()
      });

      const payload = { finalAssetId: assetId, r2Key: record.r2Key };
      saveIdempotency(String(args.userId), "finalize", idempotencyKey, payload);
      return payload as T;
    }

    case "projects:duplicateProjectForUser": {
      const source = findProjectOrThrow(String(args.userId), String(args.projectId));
      const createdAt = now();
      const duplicatedProjectId = createId("project");

      const videoContext = store.videoContexts.get(source._id);
      const analysisBrief = store.analysisBriefs.get(source._id);
      const concepts = listByProjectId(store.conceptSpecs.values(), source._id);

      if (!videoContext || !analysisBrief || concepts.length === 0) {
        throw new Error("Source project missing analysis data");
      }

      store.projects.set(duplicatedProjectId, {
        _id: duplicatedProjectId,
        userId: source.userId,
        youtubeUrl: source.youtubeUrl,
        format: source.format,
        status: "analyzed",
        projectTitle: source.projectTitle,
        channelName: source.channelName,
        variantCount: 0,
        finalCount: 0,
        createdAt,
        updatedAt: createdAt
      });

      store.videoContexts.set(duplicatedProjectId, {
        ...videoContext,
        _id: createId("videocontext"),
        projectId: duplicatedProjectId,
        createdAt
      });

      store.analysisBriefs.set(duplicatedProjectId, {
        ...analysisBrief,
        _id: createId("analysis"),
        projectId: duplicatedProjectId,
        createdAt
      });

      for (const concept of concepts) {
        const duplicatedConceptId = createId("concept");
        store.conceptSpecs.set(duplicatedConceptId, {
          ...concept,
          _id: duplicatedConceptId,
          projectId: duplicatedProjectId,
          createdAt
        });
      }

      return { projectId: duplicatedProjectId } as T;
    }

    default:
      throw new Error(`Demo runtime does not implement mutation ${name}`);
  }
}

export async function runDemoQuery<T = unknown>(name: string, args: Record<string, unknown>) {
  const store = getStore();

  switch (name) {
    case "users:getBrandKit": {
      const record = store.brandKits.get(String(args.userId));
      if (!record) {
        return null as T;
      }
      return {
        _id: record._id,
        name: record.name,
        allowedColors: record.allowedColors,
        defaultTextColor: record.defaultTextColor,
        defaultTextSize: record.defaultTextSize,
        safeArea: record.safeArea,
        lockToPalette: record.lockToPalette,
        updatedAt: record.updatedAt
      } as T;
    }

    case "users:getUserCredits": {
      const user = ensureUserRecord(String(args.userId));
      return user.monthlyCredits as T;
    }

    case "projects:getProjectForUser": {
      const project = store.projects.get(String(args.projectId));
      if (!project || project.userId !== String(args.userId)) {
        return null as T;
      }

      const concepts = sortByCreatedAtDesc(listByProjectId(store.conceptSpecs.values(), project._id));
      const jobs = sortByCreatedAtDesc(listByProjectId(store.jobs.values(), project._id));
      const variants = sortByCreatedAtDesc(listByProjectId(store.variants.values(), project._id));
      const finalAssets = sortByCreatedAtDesc(listByProjectId(store.finalAssets.values(), project._id));

      return {
        ...project,
        videoContext: store.videoContexts.get(project._id) ?? null,
        analysisBrief: store.analysisBriefs.get(project._id) ?? null,
        concepts,
        jobs,
        variants,
        finalAssets
      } as T;
    }

    case "projects:getProjectConceptForWorker": {
      const project = findProjectOrThrow(String(args.userId), String(args.projectId));
      const analysisBrief = store.analysisBriefs.get(project._id);
      const concept = Array.from(store.conceptSpecs.values()).find(
        (item) => item.projectId === project._id && item.conceptId === String(args.conceptId)
      );

      if (!analysisBrief || !concept) {
        throw new Error("Analysis data missing");
      }

      return {
        projectId: project._id,
        format: project.format,
        analysisBrief: {
          styleDirection: analysisBrief.styleDirection,
          topic: analysisBrief.topic
        },
        concept: {
          id: concept.conceptId,
          overlayText: concept.overlayText,
          compositionNotes: concept.compositionNotes,
          palette: concept.palette,
          typographyHint: concept.typographyHint,
          negativePrompt: concept.negativePrompt
        }
      } as T;
    }

    case "projects:getVariantForFinalize": {
      const project = store.projects.get(String(args.projectId));
      if (!project || project.userId !== String(args.userId)) {
        return null as T;
      }
      const variant = findVariantOrNull(project._id, String(args.variantId));
      if (!variant) {
        return null as T;
      }
      return {
        projectId: project._id,
        format: project.format,
        variant: {
          _id: variant._id,
          r2Key: variant.r2Key,
          promptSnapshot: variant.promptSnapshot
        }
      } as T;
    }

    case "projects:listProjectsForUser": {
      const limit = Math.max(1, Math.min(Number(args.limit ?? 25), 100));
      const projects = Array.from(store.projects.values())
        .filter((project) => project.userId === String(args.userId))
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, limit);

      return projects.map((project) => ({
        _id: project._id,
        youtubeUrl: project.youtubeUrl,
        format: project.format,
        status: project.status,
        updatedAt: project.updatedAt,
        createdAt: project.createdAt,
        title: project.projectTitle ?? "Untitled Project",
        channelName: project.channelName ?? "",
        variantCount: project.variantCount,
        finalCount: project.finalCount,
        latestVariantKey: project.latestVariantKey ?? null,
        latestFinalKey: project.latestFinalKey ?? null
      })) as T;
    }

    case "jobs:getJob": {
      const job = store.jobs.get(String(args.jobId));
      if (!job || job.userId !== String(args.userId)) {
        return null as T;
      }
      const concept = Array.from(store.conceptSpecs.values()).find(
        (item) => item.projectId === job.projectId && item.conceptId === job.conceptId
      );
      const variant = job.variantId ? store.variants.get(job.variantId) : null;

      return {
        jobId: job._id,
        projectId: job.projectId,
        conceptId: job.conceptId,
        conceptOverlayText: concept?.overlayText ?? null,
        status: job.state,
        progress: job.state === "queued" ? 0.1 : job.state === "processing" ? 0.5 : job.state === "completed" ? 1 : 0,
        errorCode: job.errorCode,
        variants: variant ? [variant] : []
      } as T;
    }

    default:
      throw new Error(`Demo runtime does not implement query ${name}`);
  }
}
