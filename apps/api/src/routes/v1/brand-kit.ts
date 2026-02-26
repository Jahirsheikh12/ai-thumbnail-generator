import { Router } from "express";
import { BrandKitSchema, DEFAULT_BRAND_KIT } from "@thumbnail/shared";
import { convexMutation, convexQuery } from "../../services/convexClient.js";
import { logger } from "../../config/logger.js";

export const brandKitRouter = Router();

brandKitRouter.get("/brand-kit", async (req, res) => {
  try {
    const kit = await convexQuery<{
      _id: string;
      name: string;
      allowedColors: string[];
      defaultTextColor: string;
      defaultTextSize: number;
      safeArea: { x: number; y: number; width: number; height: number };
      lockToPalette: boolean;
      updatedAt: number;
    } | null>("users:getBrandKit", {
      userId: req.auth!.sub
    });

    return res.json({ brandKit: kit ?? DEFAULT_BRAND_KIT });
  } catch (error) {
    logger.error({ error }, "brand kit fetch failed");
    return res.status(500).json({ error: "Failed to fetch brand kit" });
  }
});

brandKitRouter.put("/brand-kit", async (req, res) => {
  try {
    const parsed = BrandKitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    const payload = parsed.data;
    const saved = await convexMutation<{ brandKitId: string }>("users:upsertBrandKit", {
      userId: req.auth!.sub,
      ...payload
    });

    return res.json({
      brandKitId: saved.brandKitId,
      brandKit: payload
    });
  } catch (error) {
    logger.error({ error }, "brand kit update failed");
    return res.status(500).json({ error: "Failed to update brand kit" });
  }
});
