import express from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { v1Router } from "./routes/v1.js";
import { apiGlobalRateLimit } from "./middleware/rateLimit.js";
import { inngestHandler } from "./inngest/serve.js";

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
  res.json({ ok: true });
});

app.use("/api/inngest", inngestHandler);
app.use("/v1", apiGlobalRateLimit, v1Router);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error({ error }, "unhandled api error");
  res.status(500).json({ error: "Internal server error" });
});

app.listen(env.API_PORT, () => {
  logger.info(`API running on port ${env.API_PORT}`);
});
