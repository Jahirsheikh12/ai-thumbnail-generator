import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateObject } from "ai";
import { nanoid } from "nanoid";
import type { ThumbnailFormat } from "@thumbnail/shared";
import { z } from "zod";
import { env, isDemoRuntime } from "../config/env.js";

type VideoContext = {
  videoId: string;
  title: string;
  description: string;
  tags: string[];
  channelName: string;
  topComments: string[];
  transcriptText?: string;
};

const ConceptDraftSchema = z.object({
  overlayText: z.string().min(1),
  compositionNotes: z.string().min(1),
  palette: z.string().min(1),
  typographyHint: z.string().min(1),
  negativePrompt: z.string().min(1)
});

const StrategyResponseSchema = z.object({
  topic: z.string().min(1),
  audience: z.string().min(1),
  hooks: z.array(z.string().min(1)).max(8),
  emotionalAngles: z.array(z.string().min(1)).max(6),
  styleDirection: z.string().min(1),
  forbiddenTerms: z.array(z.string().min(1)).max(8),
  conceptSpecs: z.array(ConceptDraftSchema).min(4).max(6)
});

function getFallbackResult(context: VideoContext) {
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
      overlayText: ["DON'T MISS THIS", "THE REAL TRUTH", "WATCH THIS FIRST", "BIGGEST MISTAKE"][idx],
      compositionNotes: "Large subject on left, text on right, punchy background",
      palette: "Red / black / white contrast",
      typographyHint: "Heavy bold with stroke",
      negativePrompt: "tiny unreadable text, cluttered layout"
    }))
  };
}

export async function generateBriefAndConcepts(context: VideoContext, format: ThumbnailFormat) {
  if (isDemoRuntime() || !env.OPENROUTER_API_KEY) {
    return getFallbackResult(context);
  }

  const prompt = [
    "You are a senior YouTube creative strategist.",
    "Return a JSON object that exactly matches the schema.",
    "The output should optimize click-through rate while staying truthful and non-misleading.",
    `Target thumbnail format: ${format}.`,
    "",
    "Video context:",
    `Title: ${context.title}`,
    `Description: ${context.description}`,
    `Tags: ${context.tags.join(", ")}`,
    `Channel: ${context.channelName}`,
    `TopComments: ${context.topComments.slice(0, 5).join(" | ")}`,
    `Transcript: ${(context.transcriptText ?? "").slice(0, 6000)}`,
    "",
    "Rules for conceptSpecs:",
    "- Provide at least 4 variants.",
    "- overlayText must be punchy and short (2-6 words).",
    "- compositionNotes should describe focal subject + placement.",
    "- negativePrompt should prevent clutter, blur, and unreadable text."
  ].join("\n");

  try {
    const openrouter = createOpenRouter({
      apiKey: env.OPENROUTER_API_KEY,
      headers: {
        ...(env.OPENROUTER_SITE_URL ? { "HTTP-Referer": env.OPENROUTER_SITE_URL } : {}),
        "X-Title": env.OPENROUTER_APP_NAME
      }
    });

    const { object } = await generateObject({
      model: openrouter.chat(env.OPENROUTER_MODEL, {
        plugins: [{ id: "response-healing" }],
        provider: {
          allow_fallbacks: true
        }
      }),
      schema: StrategyResponseSchema,
      prompt,
      temperature: 0.7,
      maxOutputTokens: 1200
    });

    return {
      analysisBrief: {
        topic: object.topic,
        audience: object.audience,
        hooks: object.hooks.slice(0, 8),
        emotionalAngles: object.emotionalAngles.slice(0, 6),
        styleDirection: object.styleDirection,
        forbiddenTerms: object.forbiddenTerms.slice(0, 8)
      },
      conceptSpecs: object.conceptSpecs.slice(0, 4).map((spec) => ({
        id: nanoid(),
        overlayText: spec.overlayText,
        compositionNotes: spec.compositionNotes,
        palette: spec.palette,
        typographyHint: spec.typographyHint,
        negativePrompt: spec.negativePrompt
      }))
    };
  } catch {
    return getFallbackResult(context);
  }
}
