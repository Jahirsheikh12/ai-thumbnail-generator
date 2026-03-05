import type { Response } from "express";
import type { GenerationQuality, GenerateJobPayload } from "@thumbnail/shared";
import { isDemoRuntime } from "../config/env.js";
import { logger } from "../config/logger.js";
import { GENERATION_REQUESTED_EVENT, inngest } from "../inngest/client.js";
import { processGenerationJob } from "../services/generationPipeline.js";

type MappedDomainError = {
  status: number;
  error: string;
};

type GenerationRequestedEvent = {
  id?: string;
  name: typeof GENERATION_REQUESTED_EVENT;
  data: GenerateJobPayload;
};

type QueueJobsInput = {
  jobIds: string[];
  acceptedConceptIds: string[];
  projectId: string;
  userId: string;
  quality: GenerationQuality;
  sendEvent?: (payload: GenerationRequestedEvent) => Promise<unknown>;
};

type SignedAsset = {
  r2Key: string;
  createdAt?: number;
};

function mapDomainError(error: unknown): MappedDomainError | null {
  const message = error instanceof Error ? error.message : "Unknown error";

  if (/insufficient credits/i.test(message)) {
    return { status: 402, error: "Insufficient credits. Please wait for reset or reduce generation count." };
  }

  if (/project not found/i.test(message)) {
    return { status: 404, error: "Project not found" };
  }

  if (/variant not found/i.test(message)) {
    return { status: 404, error: "Variant not found" };
  }

  if (/no valid concept ids/i.test(message) || /invalid concept/i.test(message)) {
    return { status: 400, error: "One or more concept IDs are invalid" };
  }

  if (/analysis data missing/i.test(message) || /missing analysis/i.test(message)) {
    return { status: 409, error: "Project analysis data is incomplete. Re-run analysis." };
  }

  return null;
}

export function respondWithMappedError(res: Response, error: unknown, fallbackMessage: string) {
  const mapped = mapDomainError(error);
  if (mapped) {
    return res.status(mapped.status).json({ error: mapped.error });
  }

  logger.error({ error }, fallbackMessage);
  return res.status(500).json({ error: fallbackMessage });
}

export async function enqueueGenerationJobs(input: QueueJobsInput) {
  if (isDemoRuntime() && !input.sendEvent) {
    await Promise.all(
      input.jobIds.map((jobId, index) => {
        const conceptId = input.acceptedConceptIds[index];
        if (!conceptId) {
          throw new Error(`Missing concept ID for job ${jobId}`);
        }

        return processGenerationJob({
          jobId,
          projectId: input.projectId,
          conceptId,
          userId: input.userId,
          quality: input.quality
        });
      })
    );
    return;
  }

  const sendEvent = input.sendEvent ?? ((payload: GenerationRequestedEvent) => inngest.send(payload));

  await Promise.all(
    input.jobIds.map((jobId, index) => {
      const conceptId = input.acceptedConceptIds[index];
      if (!conceptId) {
        throw new Error(`Missing concept ID for job ${jobId}`);
      }

      return sendEvent({
        id: jobId,
        name: GENERATION_REQUESTED_EVENT,
        data: {
          jobId,
          projectId: input.projectId,
          conceptId,
          userId: input.userId,
          quality: input.quality
        }
      });
    })
  );
}

export function sortByCreatedAtDesc<T extends { createdAt?: number }>(items: T[]) {
  return [...items].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

export async function addSignedReadUrls<T extends SignedAsset>(
  items: T[],
  signUrl: (key: string, expiresInSec?: number) => Promise<string>,
  expiresInSec = 900
) {
  return Promise.all(
    items.map(async (item) => ({
      ...item,
      signedUrl: await signUrl(item.r2Key, expiresInSec)
    }))
  );
}
