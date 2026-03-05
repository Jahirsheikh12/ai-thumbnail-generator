"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type AnalysisInputCardProps = {
  youtubeUrl: string;
  format: "16:9" | "9:16";
  transcriptText: string;
  transcriptFileKey: string;
  loadingMessage: string;
  error: string;
  onYoutubeUrlChange: (value: string) => void;
  onFormatChange: (format: "16:9" | "9:16") => void;
  onTranscriptTextChange: (value: string) => void;
  onTranscriptFileSelect: (file: File) => Promise<void>;
  onAnalyze: () => Promise<void>;
};

export function AnalysisInputCard({
  youtubeUrl,
  format,
  transcriptText,
  transcriptFileKey,
  loadingMessage,
  error,
  onYoutubeUrlChange,
  onFormatChange,
  onTranscriptTextChange,
  onTranscriptFileSelect,
  onAnalyze
}: AnalysisInputCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span>New Analysis</span>
        </CardTitle>
        <CardDescription>
          Paste your YouTube video link to generate data-driven thumbnails.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            <Input
              data-testid="youtube-url-input"
              placeholder="https://www.youtube.com/watch?v=..."
              value={youtubeUrl}
              onChange={(event) => onYoutubeUrlChange(event.target.value)}
              className="flex-1"
            />
            <Button
              data-testid="analyze-button"
              onClick={() => void onAnalyze()}
              disabled={Boolean(loadingMessage)}
            >
              {loadingMessage === "Analyzing video..." ? "Analyzing..." : "Analyze"}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium mb-1.5 block">
                Format
              </label>
              <div className="flex items-center gap-2">
                <Button
                  variant={format === "16:9" ? "default" : "outline"}
                  size="sm"
                  onClick={() => onFormatChange("16:9")}
                  className="h-8"
                >
                  16:9 Landscape
                </Button>
                <Button
                  variant={format === "9:16" ? "default" : "outline"}
                  size="sm"
                  onClick={() => onFormatChange("9:16")}
                  className="h-8"
                >
                  9:16 Shorts
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium mb-1.5 block">
              Transcript (Optional)
            </label>
            <textarea
              value={transcriptText}
              onChange={(event) => onTranscriptTextChange(event.target.value)}
              placeholder="Paste transcript text to improve analysis quality..."
              className="flex min-h-[110px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium mb-1.5 block">
              Transcript File (.txt or .srt)
            </label>
            <Input
              type="file"
              accept=".txt,.srt,text/plain"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) {
                  void onTranscriptFileSelect(file);
                }
              }}
            />
            {transcriptFileKey ? (
              <p className="text-xs text-muted-foreground truncate">
                Uploaded file key: {transcriptFileKey}
              </p>
            ) : null}
          </div>
        </div>

        {error ? (
          <div className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium">
            {error}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
