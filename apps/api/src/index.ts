import express from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { env, isDemoRuntime } from "./config/env.js";
import { logger } from "./config/logger.js";
import { v1Router } from "./routes/v1.js";
import { apiGlobalRateLimit } from "./middleware/rateLimit.js";
import { inngestHandler } from "./inngest/serve.js";
import { storeUploadedObject } from "./services/r2.js";

const app = express();

app.use(
  cors({
    origin: env.WEB_ORIGIN,
    credentials: true
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(pinoHttp({ logger }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, runtimeMode: env.APP_RUNTIME_MODE });
});

app.put("/local-upload/:encodedKey", express.raw({ type: "*/*", limit: "5mb" }), async (req, res) => {
  if (!isDemoRuntime()) {
    return res.status(404).json({ error: "Local uploads are only available in demo runtime mode" });
  }

  try {
    const key = decodeURIComponent(req.params.encodedKey);
    const contentType = String(req.query.contentType ?? req.header("Content-Type") ?? "application/octet-stream");
    const body = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body ?? "");
    await storeUploadedObject(key, body, contentType);
    return res.status(200).end();
  } catch (error) {
    logger.error({ error }, "local upload failed");
    return res.status(500).json({ error: "Failed to store uploaded object" });
  }
});

app.use("/api/inngest", inngestHandler);
app.use("/v1", apiGlobalRateLimit, v1Router);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error({ error }, "unhandled api error");
  res.status(500).json({ error: "Internal server error" });
});

app.listen(env.API_PORT, () => {
  logger.info(`API running on port ${env.API_PORT} in ${env.APP_RUNTIME_MODE} mode`);
});
