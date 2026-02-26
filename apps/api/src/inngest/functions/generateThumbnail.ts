import { GenerateJobPayloadSchema, scoreVariant, type ThumbnailSize } from "@thumbnail/shared";
import { logger } from "../../config/logger.js";
import { convexMutation, convexQuery } from "../../services/convexClient.js";
import { generateImage } from "../../services/nanoBanana.js";
import { buildR2Key, uploadBuffer } from "../../services/r2.js";
import { GENERATION_REQUESTED_EVENT, inngest } from "../client.js";

type ProjectConceptForGeneration = {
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
};

function resolveThumbnailSize(format: "16:9" | "9:16"): ThumbnailSize {
  return format === "16:9" ? "1280x720" : "1080x1920";
}

function buildGenerationPrompt(projectData: ProjectConceptForGeneration) {
  return [
    `Create a professional YouTube thumbnail image for topic: ${projectData.analysisBrief.topic}.`,
    `Overlay text intent: ${projectData.concept.overlayText}`,
    `Composition: ${projectData.concept.compositionNotes}`,
    `Palette: ${projectData.concept.palette}`,
    `Typography style: ${projectData.concept.typographyHint}`,
    `Avoid: ${projectData.concept.negativePrompt}`
  ].join("\n");
}

export const generateThumbnailVariant = inngest.createFunction(
  {
    id: "generate-thumbnail-variant",
    retries: 2
  },
  { event: GENERATION_REQUESTED_EVENT },
  async ({ event, step }) => {
    const payload = GenerateJobPayloadSchema.parse(event.data);

    await step.run("mark-job-processing", async () => {
      await convexMutation("jobs:markProcessing", {
        jobId: payload.jobId,
        userId: payload.userId
      });
    });

    const projectData = await step.run("load-project-concept", () =>
      convexQuery<ProjectConceptForGeneration>("projects:getProjectConceptForWorker", {
        userId: payload.userId,
        projectId: payload.projectId,
        conceptId: payload.conceptId
      })
    );

    const size = resolveThumbnailSize(projectData.format);
    const prompt = buildGenerationPrompt(projectData);

    try {
      const r2Key = await step.run("generate-and-upload-variant", async () => {
        const imageBuffer = await generateImage(prompt, size, payload.quality);
        const key = buildR2Key(`variants/${payload.projectId}`);
        await uploadBuffer(key, imageBuffer, "image/png");
        return key;
      });

      const score = scoreVariant(projectData.concept.overlayText);

      await step.run("mark-job-completed", async () => {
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
      });
    } catch (error) {
      logger.error({ error, payload }, "inngest generation failed");

      await step.run("mark-job-failed", async () => {
        await convexMutation("jobs:markFailed", {
          jobId: payload.jobId,
          userId: payload.userId,
          errorCode: "GENERATION_FAILED"
        });
      });

      throw error;
    }
  }
);
