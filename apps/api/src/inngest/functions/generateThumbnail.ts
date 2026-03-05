import { GenerateJobPayloadSchema } from "@thumbnail/shared";
import { GENERATION_REQUESTED_EVENT, inngest } from "../client.js";
import { processGenerationJob } from "../../services/generationPipeline.js";

export const generateThumbnailVariant = inngest.createFunction(
  {
    id: "generate-thumbnail-variant",
    retries: 2
  },
  { event: GENERATION_REQUESTED_EVENT },
  async ({ event, step }) => {
    const payload = GenerateJobPayloadSchema.parse(event.data);
    await step.run("process-generation", async () => {
      await processGenerationJob(payload);
    });
  }
);
