import { Router } from "express";
import { nanoid } from "nanoid";
import { z } from "zod";
import type { GenerationQuality } from "@thumbnail/shared";
import { expensiveOperationRateLimit } from "../../middleware/rateLimit.js";
import { convexMutation, convexQuery } from "../../services/convexClient.js";
import { getSignedReadUrl } from "../../services/r2.js";
import { logger } from "../../config/logger.js";
import { addSignedReadUrls, enqueueGenerationJobs, respondWithMappedError } from "../v1-helpers.js";

export const jobsRouter = Router();

jobsRouter.get("/jobs/:jobId", async (req, res) => {
  try {
    const job = await convexQuery<{
      jobId: string;
      projectId: string;
      conceptId: string;
      conceptOverlayText?: string | null;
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
    } | null>("jobs:getJob", {
      userId: req.auth!.sub,
      jobId: req.params.jobId
    });

    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    const hydratedVariants = await addSignedReadUrls(job.variants ?? [], getSignedReadUrl, 900);

    return res.json({
      ...job,
      variants: hydratedVariants
    });
  } catch (error) {
    logger.error({ error }, "job fetch failed");
    return res.status(500).json({ error: "Failed to fetch job" });
  }
});

jobsRouter.post("/jobs/:jobId/retry", expensiveOperationRateLimit, async (req, res) => {
  try {
    const originalJob = await convexQuery<{
      jobId: string;
      projectId: string;
      conceptId: string;
    } | null>("jobs:getJob", {
      userId: req.auth!.sub,
      jobId: req.params.jobId
    });

    if (!originalJob) {
      return res.status(404).json({ error: "Job not found" });
    }

    const quality = z.enum(["medium", "high"]).catch("medium").parse((req.body ?? {})["quality"]) as GenerationQuality;
    const idempotencyKey = req.header("Idempotency-Key") ?? nanoid();

    const created = await convexMutation<{
      jobIds: string[];
      acceptedConceptIds: string[];
    }>("jobs:createGenerateJobs", {
      userId: req.auth!.sub,
      projectId: originalJob.projectId,
      conceptIds: [originalJob.conceptId],
      quality,
      idempotencyKey
    });

    await enqueueGenerationJobs({
      jobIds: created.jobIds,
      acceptedConceptIds: created.acceptedConceptIds,
      projectId: originalJob.projectId,
      userId: req.auth!.sub,
      quality
    });

    return res.status(202).json({ jobIds: created.jobIds });
  } catch (error) {
    return respondWithMappedError(res, error, "Failed to retry job");
  }
});
