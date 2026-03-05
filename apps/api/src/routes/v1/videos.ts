import { Router } from "express";
import { AnalyzeVideoInputSchema, type ThumbnailFormat } from "@thumbnail/shared";
import { expensiveOperationRateLimit } from "../../middleware/rateLimit.js";
import { fetchVideoContext } from "../../services/youtube.js";
import { normalizeTranscript } from "../../services/transcript.js";
import { generateBriefAndConcepts } from "../../services/strategyAi.js";
import { convexMutation } from "../../services/convexClient.js";
import { getObjectText } from "../../services/r2.js";
import { respondWithMappedError } from "../v1-helpers.js";

export const videosRouter = Router();

videosRouter.post("/videos/analyze", expensiveOperationRateLimit, async (req, res) => {
  try {
    const parsed = AnalyzeVideoInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    const { youtubeUrl, format, transcriptText, transcriptFileKey } = parsed.data;
    const videoContext = await fetchVideoContext(youtubeUrl);
    const transcriptFromFile = transcriptFileKey ? await getObjectText(transcriptFileKey) : undefined;
    const transcriptSourceHint = transcriptText ? "pasted" : transcriptFromFile ? "upload" : undefined;
    const normalizedTranscript = normalizeTranscript(transcriptText ?? transcriptFromFile, {
      sourceHint: transcriptSourceHint
    });

    const aiResult = await generateBriefAndConcepts(
      {
        ...videoContext,
        transcriptText: normalizedTranscript.text
      },
      format as ThumbnailFormat
    );

    const stored = await convexMutation<{
      projectId: string;
      creditsRemaining: number;
    }>("projects:createFromAnalysis", {
      userId: req.auth!.sub,
      youtubeUrl,
      format,
      videoContext: {
        ...videoContext,
        transcriptSource: normalizedTranscript.source,
        transcriptConfidence: normalizedTranscript.confidence
      },
      analysisBrief: aiResult.analysisBrief,
      conceptSpecs: aiResult.conceptSpecs
    });

    return res.json({
      projectId: stored.projectId,
      videoContext: {
        ...videoContext,
        transcriptSource: normalizedTranscript.source,
        transcriptConfidence: normalizedTranscript.confidence
      },
      analysisBrief: aiResult.analysisBrief,
      conceptSpecs: aiResult.conceptSpecs,
      creditsRemaining: stored.creditsRemaining
    });
  } catch (error) {
    return respondWithMappedError(res, error, "Failed to analyze video");
  }
});
