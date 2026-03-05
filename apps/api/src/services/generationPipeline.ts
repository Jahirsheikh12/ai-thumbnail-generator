import { GenerateJobPayloadSchema, scoreVariant, type GenerateJobPayload, type ThumbnailSize } from "@thumbnail/shared";
import { logger } from "../config/logger.js";
import { convexMutation, convexQuery } from "./convexClient.js";
import { generateImage } from "./nanoBanana.js";
import { buildR2Key, uploadBuffer } from "./r2.js";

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

export function resolveThumbnailSize(format: "16:9" | "9:16"): ThumbnailSize {
  return format === "16:9" ? "1280x720" : "1080x1920";
}

export function buildGenerationPrompt(projectData: ProjectConceptForGeneration) {
  return [
    `Create a professional YouTube thumbnail image for topic: ${projectData.analysisBrief.topic}.`,
    `Overlay text intent: ${projectData.concept.overlayText}`,
    `Composition: ${projectData.concept.compositionNotes}`,
    `Palette: ${projectData.concept.palette}`,
    `Typography style: ${projectData.concept.typographyHint}`,
    `Avoid: ${projectData.concept.negativePrompt}`
  ].join("\n");
}

export async function processGenerationJob(input: GenerateJobPayload) {
  const payload = GenerateJobPayloadSchema.parse(input);

  await convexMutation("jobs:markProcessing", {
    jobId: payload.jobId,
    userId: payload.userId
  });

  const projectData = await convexQuery<ProjectConceptForGeneration>("projects:getProjectConceptForWorker", {
    userId: payload.userId,
    projectId: payload.projectId,
    conceptId: payload.conceptId
  });

  const size = resolveThumbnailSize(projectData.format);
  const prompt = buildGenerationPrompt(projectData);

  try {
    const imageBuffer = await generateImage(prompt, size, payload.quality);
    const r2Key = buildR2Key(`variants/${payload.projectId}`);
    await uploadBuffer(r2Key, imageBuffer, "image/png");

    await convexMutation("jobs:markCompleted", {
      jobId: payload.jobId,
      userId: payload.userId,
      variant: {
        projectId: payload.projectId,
        conceptId: payload.conceptId,
        r2Key,
        width: size === "1280x720" ? 1280 : 1080,
        height: size === "1280x720" ? 720 : 1920,
        score: scoreVariant(projectData.concept.overlayText),
        promptSnapshot: prompt
      }
    });
  } catch (error) {
    logger.error({ error, payload }, "generation pipeline failed");

    await convexMutation("jobs:markFailed", {
      jobId: payload.jobId,
      userId: payload.userId,
      errorCode: "GENERATION_FAILED"
    });

    throw error;
  }
}
