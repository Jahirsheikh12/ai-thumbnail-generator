import { serve } from "inngest/express";
import { inngest } from "./client.js";
import { generateThumbnailVariant } from "./functions/generateThumbnail.js";

export const inngestFunctions = [generateThumbnailVariant];

export const inngestHandler = serve({
  client: inngest,
  functions: inngestFunctions
});
