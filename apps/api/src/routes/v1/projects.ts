import { Router } from "express";
import { nanoid } from "nanoid";
import { z } from "zod";
import { FinalizeInputSchema, GenerateInputSchema } from "@thumbnail/shared";
import { expensiveOperationRateLimit } from "../../middleware/rateLimit.js";
import { convexMutation, convexQuery } from "../../services/convexClient.js";
import { buildR2Key, getObjectBuffer, getSignedReadUrl, uploadBuffer } from "../../services/r2.js";
import { composeThumbnailDeterministic } from "../../services/compositor.js";
import { suggestTextPlacement } from "../../services/textAssistant.js";
import { logger } from "../../config/logger.js";
import { addSignedReadUrls, enqueueGenerationJobs, respondWithMappedError, sortByCreatedAtDesc } from "../v1-helpers.js";

export const projectsRouter = Router();

projectsRouter.post("/projects/:projectId/generate", expensiveOperationRateLimit, async (req, res) => {
  try {
    const parsed = GenerateInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    const idempotencyKey = req.header("Idempotency-Key") ?? nanoid();
    const projectId = String(req.params.projectId);

    const created = await convexMutation<{
      jobIds: string[];
      acceptedConceptIds: string[];
    }>("jobs:createGenerateJobs", {
      userId: req.auth!.sub,
      projectId,
      conceptIds: parsed.data.conceptIds,
      quality: parsed.data.quality,
      idempotencyKey
    });

    await enqueueGenerationJobs({
      jobIds: created.jobIds,
      acceptedConceptIds: created.acceptedConceptIds,
      projectId,
      userId: req.auth!.sub,
      quality: parsed.data.quality
    });

    return res.status(202).json({ jobIds: created.jobIds });
  } catch (error) {
    return respondWithMappedError(res, error, "Failed to queue generation");
  }
});

projectsRouter.post("/projects/:projectId/regenerate", expensiveOperationRateLimit, async (req, res) => {
  try {
    const parsed = z
      .object({
        quality: z.enum(["medium", "high"]).default("medium"),
        conceptIds: z.array(z.string()).optional()
      })
      .safeParse(req.body ?? {});

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    let conceptIds = parsed.data.conceptIds;
    if (!conceptIds || conceptIds.length === 0) {
      const project = await convexQuery<{
        concepts?: Array<{ conceptId: string }>;
      } | null>("projects:getProjectForUser", {
        userId: req.auth!.sub,
        projectId: req.params.projectId
      });

      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }

      conceptIds = (project.concepts ?? []).map((concept) => concept.conceptId);
      if (conceptIds.length === 0) {
        return res.status(409).json({ error: "No concepts found for this project" });
      }
    }

    const idempotencyKey = req.header("Idempotency-Key") ?? nanoid();
    const projectId = String(req.params.projectId);
    const created = await convexMutation<{
      jobIds: string[];
      acceptedConceptIds: string[];
    }>("jobs:createGenerateJobs", {
      userId: req.auth!.sub,
      projectId,
      conceptIds,
      quality: parsed.data.quality,
      idempotencyKey
    });

    await enqueueGenerationJobs({
      jobIds: created.jobIds,
      acceptedConceptIds: created.acceptedConceptIds,
      projectId,
      userId: req.auth!.sub,
      quality: parsed.data.quality
    });

    return res.status(202).json({ jobIds: created.jobIds });
  } catch (error) {
    return respondWithMappedError(res, error, "Failed to regenerate project");
  }
});

projectsRouter.post("/projects/:projectId/assist-text", expensiveOperationRateLimit, async (req, res) => {
  try {
    const parsed = z
      .object({
        variantId: z.string(),
        text: z.string().default("YOUR TITLE"),
        textColor: z.string().default("#ffffff"),
        textSize: z.number().default(72),
        applyBrandKit: z.boolean().optional()
      })
      .safeParse(req.body ?? {});

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    const variantResult = await convexQuery<{
      projectId: string;
      variant: {
        r2Key: string;
      };
    } | null>("projects:getVariantForFinalize", {
      userId: req.auth!.sub,
      projectId: req.params.projectId,
      variantId: parsed.data.variantId
    });

    if (!variantResult) {
      return res.status(404).json({ error: "Variant not found" });
    }

    const userBrandKit = await convexQuery<{
      allowedColors: string[];
      safeArea: { x: number; y: number; width: number; height: number };
    } | null>("users:getBrandKit", {
      userId: req.auth!.sub
    });

    const baseVariantBuffer = await getObjectBuffer(variantResult.variant.r2Key);
    const suggestion = await suggestTextPlacement({
      baseImage: baseVariantBuffer,
      text: parsed.data.text,
      textSize: parsed.data.textSize,
      preferredColor: parsed.data.textColor,
      palette: parsed.data.applyBrandKit ? userBrandKit?.allowedColors : undefined,
      safeArea: parsed.data.applyBrandKit ? userBrandKit?.safeArea : undefined
    });

    return res.json(suggestion);
  } catch (error) {
    return respondWithMappedError(res, error, "Failed to suggest text placement");
  }
});

projectsRouter.post("/projects/:projectId/finalize", expensiveOperationRateLimit, async (req, res) => {
  try {
    const parsed = FinalizeInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    const idempotencyKey = req.header("Idempotency-Key") ?? nanoid();

    const variantResult = await convexQuery<{
      projectId: string;
      format: "16:9" | "9:16";
      variant: {
        _id: string;
        r2Key: string;
        promptSnapshot: string;
      };
    } | null>("projects:getVariantForFinalize", {
      userId: req.auth!.sub,
      projectId: req.params.projectId,
      variantId: parsed.data.variantId
    });

    if (!variantResult) {
      return res.status(404).json({ error: "Variant not found" });
    }

    const userBrandKit = await convexQuery<{
      name: string;
      allowedColors: string[];
      defaultTextColor: string;
      defaultTextSize: number;
      safeArea: { x: number; y: number; width: number; height: number };
      lockToPalette: boolean;
    } | null>("users:getBrandKit", {
      userId: req.auth!.sub
    });

    const baseVariantBuffer = await getObjectBuffer(variantResult.variant.r2Key);
    const composed = await composeThumbnailDeterministic({
      baseImage: baseVariantBuffer,
      edits: parsed.data.edits,
      brandKit: userBrandKit,
      applyBrandKit: parsed.data.applyBrandKit
    });

    const finalR2Key = buildR2Key(`finals/${variantResult.projectId}`, "png");
    await uploadBuffer(finalR2Key, composed.imageBuffer, "image/png");

    const finalized = await convexMutation<{ finalAssetId: string; r2Key: string }>(
      "projects:registerFinalAsset",
      {
        userId: req.auth!.sub,
        projectId: req.params.projectId,
        variantId: parsed.data.variantId,
        edits: composed.appliedEdits,
        r2Key: finalR2Key,
        idempotencyKey
      }
    );

    const signedDownloadUrl = await getSignedReadUrl(finalized.r2Key);

    return res.json({
      finalAssetId: finalized.finalAssetId,
      signedDownloadUrl,
      appliedEdits: composed.appliedEdits,
      warnings: composed.warnings
    });
  } catch (error) {
    return respondWithMappedError(res, error, "Failed to finalize thumbnail");
  }
});

projectsRouter.get("/projects", async (req, res) => {
  try {
    const limit = Number(req.query.limit ?? 25);
    const projects = await convexQuery<
      Array<{
        _id: string;
        youtubeUrl: string;
        format: "16:9" | "9:16";
        status: string;
        updatedAt: number;
        createdAt: number;
        title: string;
        channelName: string;
        variantCount: number;
        finalCount: number;
        latestVariantKey: string | null;
        latestFinalKey: string | null;
      }>
    >("projects:listProjectsForUser", {
      userId: req.auth!.sub,
      limit: Number.isFinite(limit) ? limit : 25
    });

    const hydrated = await Promise.all(
      projects.map(async (project) => ({
        ...project,
        latestVariantUrl: project.latestVariantKey ? await getSignedReadUrl(project.latestVariantKey, 900) : null,
        latestFinalUrl: project.latestFinalKey ? await getSignedReadUrl(project.latestFinalKey, 900) : null
      }))
    );

    return res.json({ projects: hydrated });
  } catch (error) {
    logger.error({ error }, "projects list failed");
    return res.status(500).json({ error: "Failed to fetch projects" });
  }
});

projectsRouter.post("/projects/:projectId/duplicate", async (req, res) => {
  try {
    const cloned = await convexMutation<{ projectId: string }>("projects:duplicateProjectForUser", {
      userId: req.auth!.sub,
      projectId: req.params.projectId
    });

    return res.status(201).json(cloned);
  } catch (error) {
    return respondWithMappedError(res, error, "Failed to duplicate project");
  }
});

projectsRouter.get("/projects/:projectId", async (req, res) => {
  try {
    const project = await convexQuery<{
      _id: string;
      variants?: Array<{ _id: string; r2Key: string; createdAt?: number }>;
      finalAssets?: Array<{ _id: string; r2Key: string; createdAt?: number }>;
      [key: string]: unknown;
    } | null>("projects:getProjectForUser", {
      userId: req.auth!.sub,
      projectId: req.params.projectId
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const variants = await addSignedReadUrls(sortByCreatedAtDesc(project.variants ?? []), getSignedReadUrl, 900);
    const finalAssets = await addSignedReadUrls(sortByCreatedAtDesc(project.finalAssets ?? []), getSignedReadUrl, 900);

    return res.json({
      ...project,
      variants,
      finalAssets
    });
  } catch (error) {
    logger.error({ error }, "project fetch failed");
    return res.status(500).json({ error: "Failed to fetch project" });
  }
});
