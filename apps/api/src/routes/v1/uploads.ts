import { Router } from "express";
import { buildR2Key, getSignedWriteUrl } from "../../services/r2.js";
import { logger } from "../../config/logger.js";

export const uploadsRouter = Router();

uploadsRouter.post("/uploads/transcript-url", async (req, res) => {
  try {
    const { fileName, contentType } = req.body as { fileName?: string; contentType?: string };
    if (!fileName || !contentType) {
      return res.status(400).json({ error: "fileName and contentType are required" });
    }

    const extension = fileName.split(".").pop()?.toLowerCase();
    if (!extension || !["txt", "srt"].includes(extension)) {
      return res.status(400).json({ error: "Only .txt and .srt uploads are supported" });
    }

    const key = buildR2Key(`transcripts/${req.auth!.sub}`, extension);
    const uploadUrl = await getSignedWriteUrl(key, contentType);

    return res.json({ fileKey: key, uploadUrl });
  } catch (error) {
    logger.error({ error }, "transcript upload url failed");
    return res.status(500).json({ error: "Failed to create upload URL" });
  }
});
