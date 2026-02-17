import { z } from "zod";

export const ThumbnailFormatSchema = z.enum(["16:9", "9:16"]);
export type ThumbnailFormat = z.infer<typeof ThumbnailFormatSchema>;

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
  quality: z.enum(["medium", "high"]).default("medium")
});
export type GenerateInput = z.infer<typeof GenerateInputSchema>;

export const FinalizeInputSchema = z.object({
  variantId: z.string(),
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
