import { config } from "dotenv";
import { z } from "zod";

config();

const EnvSchema = z.object({
  REDIS_URL: z.string().url(),
  CONVEX_URL: z.string().url(),
  R2_ENDPOINT: z.string().url(),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_BUCKET_NAME: z.string().min(1),
  NANO_BANANA_API_KEY: z.string().min(1),
  NANO_BANANA_API_URL: z.string().url()
});

export const env = EnvSchema.parse(process.env);
