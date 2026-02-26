import type { GenerateJobPayload } from "@thumbnail/shared";
import { EventSchemas, Inngest } from "inngest";
import { env } from "../config/env.js";

export const GENERATION_REQUESTED_EVENT = "thumbnail/generation.requested";

type ThumbnailEvents = {
  [GENERATION_REQUESTED_EVENT]: {
    data: GenerateJobPayload;
  };
};

const eventSchemas = new EventSchemas().fromRecord<ThumbnailEvents>();

export const inngest = new Inngest({
  id: "ai-thumbnail-generator-api",
  schemas: eventSchemas,
  eventKey: env.INNGEST_EVENT_KEY,
  env: env.INNGEST_ENV
});
