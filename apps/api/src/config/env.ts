import { config } from "dotenv";
import { z } from "zod";

config();

const RawEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_RUNTIME_MODE: z.enum(["live", "demo"]).optional(),
  API_PORT: z.coerce.number().default(4000),
  WEB_ORIGIN: z.string().default("http://localhost:3000"),
  API_PUBLIC_BASE_URL: z.string().url().optional(),
  API_JWT_SECRET: z.string().min(32).optional(),
  NEXTAUTH_JWT_SECRET: z.string().min(16).optional(),
  CONVEX_URL: z.string().url().optional(),
  YOUTUBE_API_KEY: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  OPENROUTER_MODEL: z.string().default("meta-llama/llama-3.3-70b-instruct:free"),
  OPENROUTER_SITE_URL: z.string().url().optional(),
  OPENROUTER_APP_NAME: z.string().min(1).default("AI Thumbnail Generator"),
  NANO_BANANA_API_KEY: z.string().min(1).optional(),
  NANO_BANANA_API_URL: z.string().url().optional(),
  INNGEST_EVENT_KEY: z.string().min(1).optional(),
  INNGEST_SIGNING_KEY: z.string().min(1).optional(),
  INNGEST_ENV: z.string().min(1).optional(),
  REDIS_URL: z.string().url().optional(),
  R2_ENDPOINT: z.string().url().optional(),
  R2_ACCESS_KEY_ID: z.string().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  R2_BUCKET_NAME: z.string().min(1).optional(),
  R2_PUBLIC_BASE_URL: z.string().url().optional()
});

const rawEnv = RawEnvSchema.parse(process.env);

const DEMO_API_JWT_SECRET = "demo-api-jwt-secret-for-local-runtime-1234";
const DEMO_NEXTAUTH_JWT_SECRET = "demo-nextauth-jwt-secret";

const inferredRuntimeMode =
  rawEnv.APP_RUNTIME_MODE ??
  (rawEnv.NODE_ENV === "production" ? "live" : rawEnv.CONVEX_URL ? "live" : "demo");

export const env = {
  ...rawEnv,
  APP_RUNTIME_MODE: inferredRuntimeMode,
  API_PUBLIC_BASE_URL: rawEnv.API_PUBLIC_BASE_URL ?? `http://127.0.0.1:${rawEnv.API_PORT}`,
  API_JWT_SECRET:
    rawEnv.API_JWT_SECRET ?? (inferredRuntimeMode === "demo" ? DEMO_API_JWT_SECRET : undefined),
  NEXTAUTH_JWT_SECRET:
    rawEnv.NEXTAUTH_JWT_SECRET ??
    (inferredRuntimeMode === "demo" ? DEMO_NEXTAUTH_JWT_SECRET : undefined),
  REDIS_URL: rawEnv.REDIS_URL ?? "redis://127.0.0.1:6379"
};

export function isDemoRuntime() {
  return env.APP_RUNTIME_MODE === "demo";
}

export function requireLiveEnv<K extends keyof typeof env>(key: K) {
  const value = env[key];
  if (value === undefined || value === "") {
    throw new Error(`${String(key)} is required in live runtime mode`);
  }
  return value as NonNullable<(typeof env)[K]>;
}
