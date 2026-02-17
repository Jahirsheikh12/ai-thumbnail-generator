import { Router } from "express";
import { nanoid } from "nanoid";
import {
  AnalyzeVideoInputSchema,
  GenerateInputSchema,
  FinalizeInputSchema,
  type ThumbnailFormat
} from "@thumbnail/shared";
import { verifyNextAuthJwt, signApiJwt } from "../services/jwt.js";
import { requireAuth } from "../middleware/auth.js";
import { fetchVideoContext } from "../services/youtube.js";
import { normalizeTranscript } from "../services/transcript.js";
import { generateBriefAndConcepts } from "../services/gemini.js";
import { convexMutation, convexQuery } from "../services/convexClient.js";
import { thumbnailQueue } from "../queue/thumbnailQueue.js";
import { buildR2Key, getObjectText, getSignedReadUrl, getSignedWriteUrl, uploadBuffer } from "../services/r2.js";
import { generateThumbnailWithNanoBanana } from "../services/nanoBanana.js";
import { logger } from "../config/logger.js";

export const v1Router = Router();

v1Router.post("/auth/exchange", async (req, res) => {
  try {
    const { nextAuthJwt } = req.body as { nextAuthJwt?: string };
    if (!nextAuthJwt) {
      return res.status(400).json({ error: "nextAuthJwt is required" });
    }

    const payload = await verifyNextAuthJwt(nextAuthJwt);
    const apiToken = await signApiJwt({
      sub: String(payload.sub),
      email: payload.email ? String(payload.email) : undefined
    });

    await convexMutation("users:ensureUser", {
      userId: payload.sub,
      email: payload.email ?? null
    });

    return res.json({ apiAccessToken: apiToken.token, expiresAt: apiToken.expiresAt });
  } catch (error) {
    logger.error({ error }, "auth exchange failed");
    return res.status(401).json({ error: "Invalid NextAuth token" });
  }
});

v1Router.use(requireAuth);

v1Router.post("/uploads/transcript-url", async (req, res) => {
  try {
    const { fileName, contentType } = req.body as { fileName?: string; contentType?: string };
    if (!fileName || !contentType) {
      return res.status(400).json({ error: "fileName and contentType are required" });
    }

    const extension = fileName.split(".").pop()?.toLowerCase();
    if (!extension || !["txt", "srt"].includes(extension)) {
      return res.status(400).json({ error: "Only .txt and .srt uploads are supported" });
    }

    const key = buildR2Key(`transcripts/${req.auth!.sub}`, extension);
    const uploadUrl = await getSignedWriteUrl(key, contentType);

    return res.json({ fileKey: key, uploadUrl });
  } catch (error) {
    logger.error({ error }, "transcript upload url failed");
    return res.status(500).json({ error: "Failed to create upload URL" });
  }
});

v1Router.post("/videos/analyze", async (req, res) => {
  try {
    const parsed = AnalyzeVideoInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    const { youtubeUrl, format, transcriptText, transcriptFileKey } = parsed.data;
    const videoContext = await fetchVideoContext(youtubeUrl);
    const transcriptFromFile = transcriptFileKey ? await getObjectText(transcriptFileKey) : undefined;
    const normalizedTranscript = normalizeTranscript(transcriptText ?? transcriptFromFile);

    const aiResult = await generateBriefAndConcepts(
      {
        ...videoContext,
        transcriptText: normalizedTranscript.text
      },
      format as ThumbnailFormat
    );

    const stored = await convexMutation<{
      projectId: string;
      creditsRemaining: number;
    }>("projects:createFromAnalysis", {
      userId: req.auth!.sub,
      youtubeUrl,
      format,
      videoContext: {
        ...videoContext,
        transcriptSource: normalizedTranscript.source,
        transcriptConfidence: normalizedTranscript.confidence
      },
      analysisBrief: aiResult.analysisBrief,
      conceptSpecs: aiResult.conceptSpecs
    });

    return res.json({
      projectId: stored.projectId,
      videoContext: {
        ...videoContext,
        transcriptSource: normalizedTranscript.source,
        transcriptConfidence: normalizedTranscript.confidence
      },
      analysisBrief: aiResult.analysisBrief,
      conceptSpecs: aiResult.conceptSpecs,
      creditsRemaining: stored.creditsRemaining
    });
  } catch (error) {
    logger.error({ error }, "video analyze failed");
    return res.status(500).json({ error: "Failed to analyze video" });
  }
});

v1Router.post("/projects/:projectId/generate", async (req, res) => {
  try {
    const parsed = GenerateInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    const idempotencyKey = req.header("Idempotency-Key") ?? nanoid();

    const created = await convexMutation<{
      jobIds: string[];
      acceptedConceptIds: string[];
    }>("jobs:createGenerateJobs", {
      userId: req.auth!.sub,
      projectId: req.params.projectId,
      conceptIds: parsed.data.conceptIds,
      quality: parsed.data.quality,
      idempotencyKey
    });

    await Promise.all(
      created.jobIds.map((jobId, idx) =>
        thumbnailQueue.add(
          "generate",
          {
            jobId,
            projectId: req.params.projectId,
            conceptId: created.acceptedConceptIds[idx],
            userId: req.auth!.sub,
            quality: parsed.data.quality
          },
          {
            jobId
          }
        )
      )
    );

    return res.status(202).json({ jobIds: created.jobIds });
  } catch (error) {
    logger.error({ error }, "generate endpoint failed");
    return res.status(500).json({ error: "Failed to queue generation" });
  }
});

v1Router.get("/jobs/:jobId", async (req, res) => {
  try {
    const job = await convexQuery<{
      jobId: string;
      status: string;
      progress: number;
      errorCode?: string;
      variants: Array<{
        _id: string;
        r2Key: string;
        width: number;
        height: number;
        score: { overall: number };
      }>;
    }>("jobs:getJob", {
      userId: req.auth!.sub,
      jobId: req.params.jobId
    });

    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    const hydratedVariants = await Promise.all(
      (job.variants ?? []).map(async (variant) => ({
        ...variant,
        signedUrl: await getSignedReadUrl(variant.r2Key, 900)
      }))
    );

    return res.json({
      ...job,
      variants: hydratedVariants
    });
  } catch (error) {
    logger.error({ error }, "job fetch failed");
    return res.status(500).json({ error: "Failed to fetch job" });
  }
});

v1Router.post("/projects/:projectId/finalize", async (req, res) => {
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

    const size = variantResult.format === "16:9" ? "1280x720" : "1080x1920";
    const prompt = [
      variantResult.variant.promptSnapshot,
      `Apply these text edits: ${JSON.stringify(parsed.data.edits)}`
    ].join("\n");

    const finalImageBuffer = await generateThumbnailWithNanoBanana({
      prompt,
      size,
      quality: "high"
    });
    const finalR2Key = buildR2Key(`finals/${variantResult.projectId}`, "png");
    await uploadBuffer(finalR2Key, finalImageBuffer, "image/png");

    const finalized = await convexMutation<{ finalAssetId: string; r2Key: string }>(
      "projects:registerFinalAsset",
      {
        userId: req.auth!.sub,
        projectId: req.params.projectId,
        variantId: parsed.data.variantId,
        edits: parsed.data.edits,
        r2Key: finalR2Key,
        idempotencyKey
      }
    );

    const signedDownloadUrl = await getSignedReadUrl(finalized.r2Key);

    return res.json({
      finalAssetId: finalized.finalAssetId,
      signedDownloadUrl
    });
  } catch (error) {
    logger.error({ error }, "finalize failed");
    return res.status(500).json({ error: "Failed to finalize thumbnail" });
  }
});

v1Router.get("/projects/:projectId", async (req, res) => {
  try {
    const project = await convexQuery<{
      _id: string;
      variants?: Array<{ _id: string; r2Key: string }>;
      finalAssets?: Array<{ _id: string; r2Key: string }>;
      [key: string]: unknown;
    } | null>("projects:getProjectForUser", {
      userId: req.auth!.sub,
      projectId: req.params.projectId
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const variants = await Promise.all(
      (project.variants ?? []).map(async (variant) => ({
        ...variant,
        signedUrl: await getSignedReadUrl(variant.r2Key, 900)
      }))
    );

    const finalAssets = await Promise.all(
      (project.finalAssets ?? []).map(async (asset) => ({
        ...asset,
        signedUrl: await getSignedReadUrl(asset.r2Key, 900)
      }))
    );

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
