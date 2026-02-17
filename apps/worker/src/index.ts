import { Worker } from "bullmq";
import pino from "pino";
import { env } from "./config/env.js";
import { convexMutation, convexQuery } from "./services/convexClient.js";
import { generateImage } from "./services/nanoBanana.js";
import { uploadVariant } from "./services/r2.js";
import { scoreVariant } from "./services/scoring.js";

const logger = pino({ level: "info" });
const connection = { url: env.REDIS_URL };

type GenerateJobPayload = {
  jobId: string;
  projectId: string;
  conceptId: string;
  userId: string;
  quality: "medium" | "high";
};

new Worker<GenerateJobPayload>(
  "thumbnail-generate",
  async (job) => {
    const payload = job.data;

    await convexMutation("jobs:markProcessing", {
      jobId: payload.jobId,
      userId: payload.userId
    });

    const projectData = await convexQuery<{
      projectId: string;
      format: "16:9" | "9:16";
      concept: {
        id: string;
        overlayText: string;
        compositionNotes: string;
        palette: string;
        typographyHint: string;
        negativePrompt: string;
      };
      analysisBrief: {
        styleDirection: string;
        topic: string;
      };
    }>("projects:getProjectConceptForWorker", {
      userId: payload.userId,
      projectId: payload.projectId,
      conceptId: payload.conceptId
    });

    const size = projectData.format === "16:9" ? "1280x720" : "1080x1920";
    const prompt = [
      `Create a professional YouTube thumbnail image for topic: ${projectData.analysisBrief.topic}.`,
      `Overlay text intent: ${projectData.concept.overlayText}`,
      `Composition: ${projectData.concept.compositionNotes}`,
      `Palette: ${projectData.concept.palette}`,
      `Typography style: ${projectData.concept.typographyHint}`,
      `Avoid: ${projectData.concept.negativePrompt}`
    ].join("\n");

    try {
      const imageBuffer = await generateImage(prompt, size, payload.quality);
      const r2Key = await uploadVariant(imageBuffer, payload.projectId);
      const score = scoreVariant(projectData.concept.overlayText);

      await convexMutation("jobs:markCompleted", {
        jobId: payload.jobId,
        userId: payload.userId,
        variant: {
          projectId: payload.projectId,
          conceptId: payload.conceptId,
          r2Key,
          width: size === "1280x720" ? 1280 : 1080,
          height: size === "1280x720" ? 720 : 1920,
          score,
          promptSnapshot: prompt
        }
      });
    } catch (error) {
      logger.error({ error, payload }, "worker generation failed");
      await convexMutation("jobs:markFailed", {
        jobId: payload.jobId,
        userId: payload.userId,
        errorCode: "GENERATION_FAILED"
      });
      throw error;
    }
  },
  {
    connection,
    concurrency: 3
  }
)
  .on("completed", (job) => {
    logger.info({ jobId: job.id }, "job completed");
  })
  .on("failed", (job, error) => {
    logger.error({ jobId: job?.id, error }, "job failed");
  });

logger.info("Worker started and listening for thumbnail jobs");
