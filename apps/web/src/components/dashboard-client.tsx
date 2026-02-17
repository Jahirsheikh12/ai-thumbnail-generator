"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { nanoid } from "nanoid";
import type { AnalyzeVideoResponse } from "@thumbnail/shared";
import { analyzeVideo, apiFetch, exchangeForApiToken } from "@/lib/api";
import { EditorCanvas } from "@/components/editor-canvas";

type JobState = {
  status: "queued" | "processing" | "completed" | "failed";
  variants?: Array<{
    _id: string;
    r2Key: string;
    signedUrl?: string;
    width: number;
    height: number;
    score: { overall: number };
  }>;
};

export function DashboardClient() {
  const { data: session } = useSession();
  const [apiToken, setApiToken] = useState<string>("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [format, setFormat] = useState<"16:9" | "9:16">("16:9");
  const [transcriptText, setTranscriptText] = useState("");
  const [transcriptFileKey, setTranscriptFileKey] = useState("");
  const [analysis, setAnalysis] = useState<AnalyzeVideoResponse | null>(null);
  const [jobIds, setJobIds] = useState<string[]>([]);
  const [jobs, setJobs] = useState<Record<string, JobState>>({});
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [finalUrl, setFinalUrl] = useState<string>("");
  const [text, setText] = useState("YOUR TITLE");
  const [textSize, setTextSize] = useState(72);
  const [textColor, setTextColor] = useState("#ffffff");
  const [x, setX] = useState(50);
  const [y, setY] = useState(100);
  const [stroke, setStroke] = useState(true);
  const [shadow, setShadow] = useState(true);
  const [loading, setLoading] = useState<string>("");
  const [error, setError] = useState<string>("");

  async function ensureApiToken() {
    if (apiToken) {
      return apiToken;
    }

    const existing = typeof window !== "undefined" ? window.localStorage.getItem("apiAccessToken") : null;
    if (existing) {
      setApiToken(existing);
      return existing;
    }

    const exchange = await exchangeForApiToken();
    setApiToken(exchange.apiAccessToken);
    window.localStorage.setItem("apiAccessToken", exchange.apiAccessToken);
    return exchange.apiAccessToken;
  }

  async function runAnalyze() {
    setError("");
    setLoading("Analyzing video...");

    try {
      const token = await ensureApiToken();
      const result = await analyzeVideo(token, {
        youtubeUrl,
        format,
        transcriptText: transcriptText || undefined,
        transcriptFileKey: transcriptFileKey || undefined
      });
      setAnalysis(result);
      setLoading("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analyze failed");
      setLoading("");
    }
  }

  async function handleTranscriptFileUpload(file: File) {
    setError("");
    setLoading("Uploading transcript file...");

    try {
      const token = await ensureApiToken();
      const uploadInfo = await apiFetch<{ fileKey: string; uploadUrl: string }>("/v1/uploads/transcript-url", token, {
        method: "POST",
        body: {
          fileName: file.name,
          contentType: file.type || "text/plain"
        }
      });

      const upload = await fetch(uploadInfo.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || "text/plain"
        },
        body: file
      });

      if (!upload.ok) {
        throw new Error("Transcript upload failed");
      }

      setTranscriptFileKey(uploadInfo.fileKey);
      setLoading("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transcript upload failed");
      setLoading("");
    }
  }

  async function generateVariants() {
    if (!analysis) {
      return;
    }

    setLoading("Queueing generation...");
    setError("");

    try {
      const token = await ensureApiToken();
      const generated = await apiFetch<{ jobIds: string[] }>(
        `/v1/projects/${analysis.projectId}/generate`,
        token,
        {
          method: "POST",
          idempotencyKey: nanoid(),
          body: {
            conceptIds: analysis.conceptSpecs.map((c) => c.id),
            quality: "medium"
          }
        }
      );

      setJobIds(generated.jobIds);
      setLoading("Generating variants...");

      const poll = async () => {
        const states = await Promise.all(
          generated.jobIds.map((jobId) =>
            apiFetch<JobState>(`/v1/jobs/${jobId}`, token).then((state) => ({ jobId, state }))
          )
        );

        const next: Record<string, JobState> = {};
        for (const item of states) {
          next[item.jobId] = item.state;
        }
        setJobs(next);

        const allDone = states.every((item) => item.state.status === "completed" || item.state.status === "failed");
        if (!allDone) {
          window.setTimeout(poll, 4000);
        } else {
          setLoading("");
        }
      };

      await poll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generate failed");
      setLoading("");
    }
  }

  const variants = useMemo(() => {
    return Object.values(jobs).flatMap((state) => state.variants ?? []);
  }, [jobs]);

  const activeVariant = variants.find((v) => v._id === selectedVariant) ?? variants[0];

  async function finalize() {
    if (!analysis || !activeVariant) {
      return;
    }

    setLoading("Finalizing thumbnail...");

    try {
      const token = await ensureApiToken();
      const result = await apiFetch<{ finalAssetId: string; signedDownloadUrl: string }>(
        `/v1/projects/${analysis.projectId}/finalize`,
        token,
        {
          method: "POST",
          idempotencyKey: nanoid(),
          body: {
            variantId: activeVariant._id,
            quality: "high",
            edits: { text, textColor, textSize, x, y, stroke, shadow }
          }
        }
      );

      setFinalUrl(result.signedDownloadUrl);
      setLoading("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Finalize failed");
      setLoading("");
    }
  }

  if (!session) {
    return <p className="text-ink/80">Sign in to start generating thumbnails.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-ink/15 bg-white p-5 shadow-card">
        <h2 className="text-xl font-bold text-ink">1) Analyze YouTube Video</h2>
        <p className="mt-1 text-sm text-ink/70">
          Shorts note: YouTube Shorts currently use frame-based thumbnail behavior. 9:16 outputs are creative assets.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <input
            className="rounded-lg border border-ink/20 px-3 py-2"
            placeholder="Paste YouTube URL"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
          />
          <select
            className="rounded-lg border border-ink/20 px-3 py-2"
            value={format}
            onChange={(e) => setFormat(e.target.value as "16:9" | "9:16")}
          >
            <option value="16:9">Long Form (16:9)</option>
            <option value="9:16">Shorts Concept (9:16)</option>
          </select>
          <textarea
            className="min-h-28 rounded-lg border border-ink/20 px-3 py-2 md:col-span-2"
            placeholder="Optional transcript text (.txt/.srt paste)"
            value={transcriptText}
            onChange={(e) => setTranscriptText(e.target.value)}
          />
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm text-ink/70">Optional transcript file (.txt/.srt)</label>
            <input
              type="file"
              accept=".txt,.srt,text/plain"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleTranscriptFileUpload(file);
                }
              }}
            />
            {transcriptFileKey ? <p className="mt-1 text-xs text-green-700">Transcript uploaded and linked.</p> : null}
          </div>
        </div>
        <button
          onClick={runAnalyze}
          className="mt-4 rounded-lg bg-ink px-4 py-2 font-semibold text-cloud"
          disabled={!!loading}
        >
          Analyze Video
        </button>
      </div>

      {analysis ? (
        <div className="rounded-2xl border border-ink/15 bg-white p-5 shadow-card">
          <h2 className="text-xl font-bold text-ink">2) Generate Variants</h2>
          <p className="mt-1 text-sm text-ink/70">Credits left: {analysis.creditsRemaining}</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {analysis.conceptSpecs.map((concept) => (
              <div key={concept.id} className="rounded-xl border border-ink/10 p-3">
                <p className="text-sm font-bold text-ink">{concept.overlayText}</p>
                <p className="text-xs text-ink/70">{concept.compositionNotes}</p>
              </div>
            ))}
          </div>
          <button
            onClick={generateVariants}
            className="mt-4 rounded-lg bg-ember px-4 py-2 font-semibold text-white"
            disabled={!!loading}
          >
            Generate 4 Variants
          </button>
        </div>
      ) : null}

      {jobIds.length > 0 ? (
        <div className="rounded-2xl border border-ink/15 bg-white p-5 shadow-card">
          <h2 className="text-xl font-bold text-ink">3) Variant Gallery</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {variants.map((variant) => (
              <button
                key={variant._id}
                className={`rounded-xl border p-2 text-left ${selectedVariant === variant._id ? "border-ember" : "border-ink/15"}`}
                onClick={() => setSelectedVariant(variant._id)}
              >
                {variant.signedUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={variant.signedUrl} alt="Generated variant" className="h-40 w-full rounded-lg object-cover" />
                ) : (
                  <div className="flex h-40 items-center justify-center rounded-lg bg-cloud text-sm text-ink/60">Pending preview...</div>
                )}
                <p className="mt-2 text-xs text-ink/80">Score: {variant.score.overall}</p>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {activeVariant?.signedUrl ? (
        <div className="rounded-2xl border border-ink/15 bg-white p-5 shadow-card">
          <h2 className="text-xl font-bold text-ink">4) Edit + Finalize</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
            <EditorCanvas
              imageUrl={activeVariant.signedUrl}
              width={activeVariant.width >= activeVariant.height ? 640 : 360}
              height={activeVariant.width >= activeVariant.height ? 360 : 640}
              text={text}
              color={textColor}
              size={textSize}
              x={x}
              y={y}
              stroke={stroke}
              shadow={shadow}
            />
            <div className="space-y-3">
              <input className="w-full rounded-lg border border-ink/20 px-3 py-2" value={text} onChange={(e) => setText(e.target.value)} />
              <input className="w-full rounded-lg border border-ink/20 px-3 py-2" type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
              <label className="block text-sm">Text Size: {textSize}</label>
              <input type="range" min={32} max={130} value={textSize} onChange={(e) => setTextSize(Number(e.target.value))} />
              <label className="block text-sm">X: {x}</label>
              <input type="range" min={0} max={600} value={x} onChange={(e) => setX(Number(e.target.value))} />
              <label className="block text-sm">Y: {y}</label>
              <input type="range" min={0} max={600} value={y} onChange={(e) => setY(Number(e.target.value))} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={stroke} onChange={(e) => setStroke(e.target.checked)} /> Stroke</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={shadow} onChange={(e) => setShadow(e.target.checked)} /> Shadow</label>
              <button onClick={finalize} className="rounded-lg bg-pine px-4 py-2 font-semibold text-white" disabled={!!loading}>
                Finalize High Quality
              </button>
              {finalUrl ? (
                <a href={finalUrl} target="_blank" rel="noreferrer" className="inline-block rounded-lg bg-amber px-4 py-2 font-semibold text-ink">
                  Download Final Thumbnail
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {loading ? <p className="text-sm text-ink/70">{loading}</p> : null}
      {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
    </div>
  );
}
