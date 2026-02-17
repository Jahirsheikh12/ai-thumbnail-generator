import { Queue } from "bullmq";
import { env } from "../config/env.js";

const connection = { url: env.REDIS_URL };

export type GenerateJobPayload = {
  jobId: string;
  projectId: string;
  conceptId: string;
  userId: string;
  quality: "medium" | "high";
};

export const thumbnailQueue = new Queue<GenerateJobPayload, unknown, "generate">("thumbnail-generate", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000
    },
    removeOnComplete: true,
    removeOnFail: false
  }
});
