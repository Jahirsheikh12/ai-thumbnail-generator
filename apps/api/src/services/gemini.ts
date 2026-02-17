import { GoogleGenerativeAI } from "@google/generative-ai";
import { nanoid } from "nanoid";
import type { ThumbnailFormat } from "@thumbnail/shared";
import { env } from "../config/env.js";

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

type VideoContext = {
  videoId: string;
  title: string;
  description: string;
  tags: string[];
  channelName: string;
  topComments: string[];
  transcriptText?: string;
};

export async function generateBriefAndConcepts(context: VideoContext, format: ThumbnailFormat) {
  const model = genAI.getGenerativeModel({ model: env.GEMINI_MODEL });

  const prompt = `You are a senior YouTube creative strategist.
Return JSON with keys: topic, audience, hooks, emotionalAngles, styleDirection, forbiddenTerms, conceptSpecs.
conceptSpecs must be array of 4 objects with keys: overlayText, compositionNotes, palette, typographyHint, negativePrompt.
Format target: ${format}.

Video context:
Title: ${context.title}
Description: ${context.description}
Tags: ${context.tags.join(", ")}
Channel: ${context.channelName}
TopComments: ${context.topComments.slice(0, 5).join(" | ")}
Transcript: ${(context.transcriptText ?? "").slice(0, 6000)}
`;

  try {
    const res = await model.generateContent(prompt);
    const text = res.response.text();

    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}");
    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error("Gemini did not return JSON");
    }

    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));

    const conceptSpecs = (parsed.conceptSpecs ?? []).slice(0, 4).map((spec: Record<string, string>) => ({
      id: nanoid(),
      overlayText: spec.overlayText ?? "",
      compositionNotes: spec.compositionNotes ?? "",
      palette: spec.palette ?? "",
      typographyHint: spec.typographyHint ?? "",
      negativePrompt: spec.negativePrompt ?? ""
    }));

    return {
      analysisBrief: {
        topic: parsed.topic ?? context.title,
        audience: parsed.audience ?? "General YouTube audience",
        hooks: Array.isArray(parsed.hooks) ? parsed.hooks.slice(0, 8) : [],
        emotionalAngles: Array.isArray(parsed.emotionalAngles) ? parsed.emotionalAngles.slice(0, 6) : [],
        styleDirection: parsed.styleDirection ?? "High-contrast, clean focal point",
        forbiddenTerms: Array.isArray(parsed.forbiddenTerms) ? parsed.forbiddenTerms.slice(0, 8) : []
      },
      conceptSpecs: conceptSpecs.length
        ? conceptSpecs
        : [0, 1, 2, 3].map((idx) => ({
            id: nanoid(),
            overlayText: `Concept ${idx + 1}`,
            compositionNotes: "Single focal subject, strong directional lighting",
            palette: "Cinematic high contrast",
            typographyHint: "Bold condensed sans-serif",
            negativePrompt: "blurry text, low contrast"
          }))
    };
  } catch {
    return {
      analysisBrief: {
        topic: context.title,
        audience: "YouTube viewers interested in this topic",
        hooks: ["Watch before everyone", "This changes everything", "Most people miss this"],
        emotionalAngles: ["curiosity", "surprise", "urgency"],
        styleDirection: "Bold colors, high contrast, face/emotion-first",
        forbiddenTerms: ["clickbait spam", "misleading claims"]
      },
      conceptSpecs: [0, 1, 2, 3].map((idx) => ({
        id: nanoid(),
        overlayText: [
          "DON'T MISS THIS",
          "THE REAL TRUTH",
          "WATCH THIS FIRST",
          "BIGGEST MISTAKE"
        ][idx],
        compositionNotes: "Large subject on left, text on right, punchy background",
        palette: "Red / black / white contrast",
        typographyHint: "Heavy bold with stroke",
        negativePrompt: "tiny unreadable text, cluttered layout"
      }))
    };
  }
}
