import type { AnalyzeVideoResponse } from "@thumbnail/shared";

export type VariantScore = {
  readability?: number;
  contrast?: number;
  subjectFocus?: number;
  hookStrength?: number;
  overall: number;
};

export type Variant = {
  _id: string;
  r2Key: string;
  signedUrl?: string;
  width: number;
  height: number;
  conceptId?: string;
  score: VariantScore;
};

export type JobState = {
  jobId: string;
  projectId: string;
  conceptId: string;
  conceptOverlayText?: string | null;
  status: "queued" | "processing" | "completed" | "failed";
  progress: number;
  errorCode?: string;
  variants?: Variant[];
};

export type AnalysisState = Omit<AnalyzeVideoResponse, "creditsRemaining"> & {
  creditsRemaining?: number | null;
};

export type ProjectSummary = {
  _id: string;
  youtubeUrl: string;
  format: "16:9" | "9:16";
  status: string;
  updatedAt: number;
  createdAt: number;
  title: string;
  channelName: string;
  variantCount: number;
  finalCount: number;
  latestVariantUrl: string | null;
  latestFinalUrl: string | null;
};

export type ProjectDetails = {
  _id: string;
  youtubeUrl: string;
  format: "16:9" | "9:16";
  status: string;
  selectedVariantId?: string;
  videoContext?: {
    videoId: string;
    title: string;
    description: string;
    tags: string[];
    channelName: string;
    topComments: string[];
    transcriptSource: "none" | "upload" | "pasted";
    transcriptConfidence: number;
  };
  analysisBrief?: {
    topic: string;
    audience: string;
    hooks: string[];
    emotionalAngles: string[];
    styleDirection: string;
    forbiddenTerms: string[];
  };
  concepts?: Array<{
    conceptId: string;
    overlayText: string;
    compositionNotes: string;
    palette: string;
    typographyHint: string;
    negativePrompt: string;
  }>;
  jobs?: Array<{ _id: string }>;
  variants?: Variant[];
  finalAssets?: Array<{ _id: string; signedUrl?: string }>;
};

export type ExperimentPack = {
  id: string;
  variantId: string;
  thumbnailUrl: string;
  title: string;
  hook: string;
  score: number;
};
