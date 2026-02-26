import { Router } from "express";
import { publicAuthExchangeRateLimit } from "../../middleware/rateLimit.js";
import { verifyNextAuthJwt, signApiJwt } from "../../services/jwt.js";
import { convexMutation } from "../../services/convexClient.js";
import { logger } from "../../config/logger.js";

export const authRouter = Router();

authRouter.post("/auth/exchange", publicAuthExchangeRateLimit, async (req, res) => {
  try {
    const { nextAuthJwt } = req.body as { nextAuthJwt?: string };
    if (!nextAuthJwt) {
      return res.status(400).json({ error: "nextAuthJwt is required" });
    }

    const payload = await verifyNextAuthJwt(nextAuthJwt);
    const apiToken = await signApiJwt({
      sub: String(payload.sub),
      email: payload.email ? String(payload.email) : undefined
    });

    await convexMutation("users:ensureUser", {
      userId: payload.sub,
      email: payload.email ?? null
    });

    return res.json({ apiAccessToken: apiToken.token, expiresAt: apiToken.expiresAt });
  } catch (error) {
    logger.error({ error }, "auth exchange failed");
    return res.status(401).json({ error: "Invalid NextAuth token" });
  }
});
