import { z } from "zod";

export const ThumbnailFormatSchema = z.enum(["16:9", "9:16"]);
export type ThumbnailFormat = z.infer<typeof ThumbnailFormatSchema>;

export const GenerationQualitySchema = z.enum(["medium", "high"]);
export type GenerationQuality = z.infer<typeof GenerationQualitySchema>;

export const ThumbnailSizeSchema = z.enum(["1280x720", "1080x1920"]);
export type ThumbnailSize = z.infer<typeof ThumbnailSizeSchema>;

export const AnalyzeVideoInputSchema = z.object({
  youtubeUrl: z.string().url(),
  format: ThumbnailFormatSchema,
  transcriptText: z.string().optional(),
  transcriptFileKey: z.string().optional()
});
export type AnalyzeVideoInput = z.infer<typeof AnalyzeVideoInputSchema>;

export const ConceptSpecSchema = z.object({
  id: z.string(),
  overlayText: z.string(),
  compositionNotes: z.string(),
  palette: z.string(),
  typographyHint: z.string(),
  negativePrompt: z.string()
});
export type ConceptSpec = z.infer<typeof ConceptSpecSchema>;

export const AnalyzeVideoResponseSchema = z.object({
  projectId: z.string(),
  videoContext: z.object({
    videoId: z.string(),
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
    channelName: z.string(),
    topComments: z.array(z.string()),
    transcriptSource: z.enum(["none", "upload", "pasted"]),
    transcriptConfidence: z.number()
  }),
  analysisBrief: z.object({
    topic: z.string(),
    audience: z.string(),
    hooks: z.array(z.string()),
    emotionalAngles: z.array(z.string()),
    styleDirection: z.string(),
    forbiddenTerms: z.array(z.string())
  }),
  conceptSpecs: z.array(ConceptSpecSchema),
  creditsRemaining: z.number()
});
export type AnalyzeVideoResponse = z.infer<typeof AnalyzeVideoResponseSchema>;

export const GenerateInputSchema = z.object({
  conceptIds: z.array(z.string()).min(1),
  quality: GenerationQualitySchema.default("medium")
});
export type GenerateInput = z.infer<typeof GenerateInputSchema>;

export const FinalizeInputSchema = z.object({
  variantId: z.string(),
  applyBrandKit: z.boolean().optional(),
  edits: z.object({
    text: z.string().optional(),
    textColor: z.string().optional(),
    textSize: z.number().optional(),
    x: z.number().optional(),
    y: z.number().optional(),
    shadow: z.boolean().optional(),
    stroke: z.boolean().optional()
  }),
  quality: z.enum(["high"]).default("high")
});
export type FinalizeInput = z.infer<typeof FinalizeInputSchema>;

export const JobStatusSchema = z.enum(["queued", "processing", "completed", "failed"]);
export type JobStatus = z.infer<typeof JobStatusSchema>;

export const VariantScoreSchema = z.object({
  readability: z.number(),
  contrast: z.number(),
  subjectFocus: z.number(),
  hookStrength: z.number(),
  overall: z.number()
});
export type VariantScore = z.infer<typeof VariantScoreSchema>;

export const GenerateJobPayloadSchema = z.object({
  jobId: z.string(),
  projectId: z.string(),
  conceptId: z.string(),
  userId: z.string(),
  quality: GenerationQualitySchema
});
export type GenerateJobPayload = z.infer<typeof GenerateJobPayloadSchema>;

export const BrandKitSchema = z.object({
  name: z.string(),
  allowedColors: z.array(z.string()),
  defaultTextColor: z.string(),
  defaultTextSize: z.number(),
  safeArea: z.object({
    x: z.number(),
    y: z.number(),
    width: z.number(),
    height: z.number()
  }),
  lockToPalette: z.boolean()
});
export type BrandKit = z.infer<typeof BrandKitSchema>;

export const DEFAULT_BRAND_KIT: BrandKit = {
  name: "Default Brand Kit",
  allowedColors: ["#ffffff", "#121212", "#d04721", "#eda31e"],
  defaultTextColor: "#ffffff",
  defaultTextSize: 72,
  safeArea: {
    x: 920,
    y: 24,
    width: 340,
    height: 140
  },
  lockToPalette: false
};

const HOOK_STRENGTH_PATTERN = /\b(WHY|HOW|TRUTH|MISTAKE|FIRST|NOW|DON'T)\b/i;

export function scoreVariant(overlayText: string): VariantScore {
  const readability = Math.max(0.4, 1 - overlayText.length / 80);
  const contrast = 0.8;
  const subjectFocus = 0.75;
  const hookStrength = HOOK_STRENGTH_PATTERN.test(overlayText) ? 0.9 : 0.72;
  const overall = (readability + contrast + subjectFocus + hookStrength) / 4;

  return {
    readability: Number(readability.toFixed(2)),
    contrast,
    subjectFocus,
    hookStrength,
    overall: Number(overall.toFixed(2))
  };
}
