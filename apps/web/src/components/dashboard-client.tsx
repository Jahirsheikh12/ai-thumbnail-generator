"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { nanoid } from "nanoid";
import type { BrandKit } from "@thumbnail/shared";
import { analyzeVideo, apiFetch, fetchBrandKit } from "@/lib/api";
import { clearApiAuthToken, createApiAuth } from "@/lib/api-auth";
import { EditorCanvas } from "@/components/editor-canvas";
import { AnalysisInputCard } from "@/components/dashboard/analysis-input-card";
import { ProjectLibraryPanel } from "@/components/dashboard/project-library-panel";
import type {
  AnalysisState,
  ExperimentPack,
  JobState,
  ProjectDetails,
  ProjectSummary,
  Variant
} from "@/components/dashboard/types";
import { mergeVariants, normalizeHexColor, scoreTextHook } from "@/components/dashboard/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function DashboardClient() {
  const { data: session } = useSession();
  const auth = useMemo(() => createApiAuth(), []);
  const pollTimerRef = useRef<number | null>(null);

  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [format, setFormat] = useState<"16:9" | "9:16">("16:9");
  const [transcriptText, setTranscriptText] = useState("");
  const [transcriptFileKey, setTranscriptFileKey] = useState("");

  const [analysis, setAnalysis] = useState<AnalysisState | null>(null);
  const [activeProjectId, setActiveProjectId] = useState("");
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [projectSearch, setProjectSearch] = useState("");
  const [projectStatusFilter, setProjectStatusFilter] = useState("all");

  const [jobIds, setJobIds] = useState<string[]>([]);
  const [jobs, setJobs] = useState<Record<string, JobState>>({});
  const [projectVariants, setProjectVariants] = useState<Variant[]>([]);

  const [selectedVariant, setSelectedVariant] = useState("");
  const [finalUrl, setFinalUrl] = useState("");
  const [finalWarnings, setFinalWarnings] = useState<string[]>([]);

  const [text, setText] = useState("YOUR TITLE");
  const [textSize, setTextSize] = useState(72);
  const [textColor, setTextColor] = useState("#ffffff");
  const [x, setX] = useState(50);
  const [y, setY] = useState(100);
  const [stroke, setStroke] = useState(true);
  const [shadow, setShadow] = useState(true);

  const [brandKit, setBrandKit] = useState<BrandKit | null>(null);
  const [applyBrandKit, setApplyBrandKit] = useState(true);

  const [legibilityScore, setLegibilityScore] = useState<number | null>(null);
  const [assistantWarnings, setAssistantWarnings] = useState<string[]>([]);

  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current);
      }
    };
  }, []);

  const resetGenerationState = useCallback(() => {
    setActiveProjectId("");
    setAnalysis(null);
    setJobIds([]);
    setJobs({});
    setProjectVariants([]);
    setSelectedVariant("");
    setFinalUrl("");
    setFinalWarnings([]);
    setLegibilityScore(null);
    setAssistantWarnings([]);
  }, []);

  const loadProjectList = useCallback(async () => {
    const result = await apiFetch<{ projects: ProjectSummary[] }>(
      "/v1/projects",
      auth,
    );
    setProjects(result.projects);
  }, [auth]);

  const loadBrandKit = useCallback(async () => {
    const kit = await fetchBrandKit(auth);
    setBrandKit(kit);
  }, [auth]);

  const pollJobs = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) {
        return;
      }

      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }

      const states = await Promise.all(
        ids.map((jobId) =>
          apiFetch<Omit<JobState, "jobId"> & { jobId: string }>(
            `/v1/jobs/${jobId}`,
            auth,
          ),
        ),
      );

      setJobs((prev) => {
        const next = { ...prev };
        for (const state of states) {
          next[state.jobId] = state;
        }
        return next;
      });

      const nextVariants = states.flatMap((state) => state.variants ?? []);
      setProjectVariants((prev) => mergeVariants(prev, nextVariants));

      const pending = states.some(
        (state) => state.status === "queued" || state.status === "processing",
      );
      if (pending) {
        pollTimerRef.current = window.setTimeout(() => {
          void pollJobs(ids);
        }, 3500);
      } else {
        pollTimerRef.current = null;
        setLoading("");
      }
    },
    [auth],
  );

  useEffect(() => {
    if (!session) {
      clearApiAuthToken();
      return;
    }

    setLoading("Loading projects...");
    Promise.all([loadProjectList(), loadBrandKit()])
      .then(() => setLoading(""))
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Failed to load workspace",
        );
        setLoading("");
      });
  }, [loadBrandKit, loadProjectList, session]);

  async function runAnalyze() {
    if (!youtubeUrl.trim()) {
      setError("Please paste a YouTube URL.");
      return;
    }

    setError("");
    setLoading("Analyzing video...");
    resetGenerationState();

    try {
      const result = await analyzeVideo(auth, {
        youtubeUrl,
        format,
        transcriptText: transcriptText || undefined,
        transcriptFileKey: transcriptFileKey || undefined,
      });

      setAnalysis(result);
      setActiveProjectId(result.projectId);
      setLoading("");
      await loadProjectList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analyze failed");
      setLoading("");
    }
  }

  async function handleTranscriptFileUpload(file: File) {
    setError("");
    setLoading("Uploading transcript file...");

    try {
      const uploadInfo = await apiFetch<{ fileKey: string; uploadUrl: string }>(
        "/v1/uploads/transcript-url",
        auth,
        {
          method: "POST",
          body: {
            fileName: file.name,
            contentType: file.type || "text/plain",
          },
        },
      );

      const upload = await fetch(uploadInfo.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || "text/plain",
        },
        body: file,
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

  async function queueGenerate(conceptIds: string[]) {
    if (!analysis) {
      return;
    }

    const generated = await apiFetch<{ jobIds: string[] }>(
      `/v1/projects/${analysis.projectId}/generate`,
      auth,
      {
        method: "POST",
        idempotencyKey: nanoid(),
        body: {
          conceptIds,
          quality: "medium",
        },
      },
    );

    const nextIds = Array.from(new Set([...jobIds, ...generated.jobIds]));
    setJobIds(nextIds);
    setLoading("Generating variants...");
    await pollJobs(nextIds);
  }

  async function generateVariants() {
    if (!analysis) {
      return;
    }

    setLoading("Queueing generation...");
    setError("");

    try {
      await queueGenerate(analysis.conceptSpecs.map((concept) => concept.id));
      setLoading("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generate failed");
      setLoading("");
    }
  }

  async function retryJob(jobId: string) {
    setError("");
    setLoading("Retrying failed concept...");

    try {
      const retried = await apiFetch<{ jobIds: string[] }>(
        `/v1/jobs/${jobId}/retry`,
        auth,
        {
          method: "POST",
          idempotencyKey: nanoid(),
          body: { quality: "medium" },
        },
      );
      const nextIds = Array.from(new Set([...jobIds, ...retried.jobIds]));
      setJobIds(nextIds);
      await pollJobs(nextIds);
      setLoading("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retry failed");
      setLoading("");
    }
  }

  async function regenerateProject(projectId: string) {
    setError("");
    setLoading("Regenerating selected project...");

    try {
      const regenerated = await apiFetch<{ jobIds: string[] }>(
        `/v1/projects/${projectId}/regenerate`,
        auth,
        {
          method: "POST",
          idempotencyKey: nanoid(),
          body: { quality: "medium" },
        },
      );

      const nextIds = Array.from(new Set([...jobIds, ...regenerated.jobIds]));
      setJobIds(nextIds);
      await pollJobs(nextIds);
      await loadProjectList();
      setLoading("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Regenerate failed");
      setLoading("");
    }
  }

  async function duplicateProject(projectId: string) {
    setError("");
    setLoading("Duplicating project...");

    try {
      const duplicated = await apiFetch<{ projectId: string }>(
        `/v1/projects/${projectId}/duplicate`,
        auth,
        {
          method: "POST",
          body: {},
        },
      );
      await loadProjectList();
      await loadProjectDetails(duplicated.projectId);
      setLoading("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Duplicate failed");
      setLoading("");
    }
  }

  async function loadProjectDetails(projectId: string) {
    setError("");
    setLoading("Loading project...");

    try {
      const project = await apiFetch<ProjectDetails>(
        `/v1/projects/${projectId}`,
        auth,
      );

      if (
        !project.videoContext ||
        !project.analysisBrief ||
        !project.concepts
      ) {
        throw new Error("Project analysis data is incomplete.");
      }

      const mapped: AnalysisState = {
        projectId: String(project._id),
        videoContext: project.videoContext,
        analysisBrief: project.analysisBrief,
        conceptSpecs: project.concepts.map((concept) => ({
          id: concept.conceptId,
          overlayText: concept.overlayText,
          compositionNotes: concept.compositionNotes,
          palette: concept.palette,
          typographyHint: concept.typographyHint,
          negativePrompt: concept.negativePrompt,
        })),
        creditsRemaining: null,
      };

      setAnalysis(mapped);
      setActiveProjectId(String(project._id));
      setYoutubeUrl(project.youtubeUrl);
      setFormat(project.format);
      setProjectVariants(project.variants ?? []);
      setJobIds((project.jobs ?? []).map((job) => String(job._id)));

      const latestFinal = project.finalAssets?.[0]?.signedUrl ?? "";
      setFinalUrl(latestFinal);
      setSelectedVariant(
        project.selectedVariantId
          ? String(project.selectedVariantId)
          : (project.variants?.[0]?._id ?? ""),
      );

      const ids = (project.jobs ?? []).map((job) => String(job._id));
      if (ids.length > 0) {
        await pollJobs(ids);
      } else {
        setJobs({});
      }

      setLoading("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load project failed");
      setLoading("");
    }
  }

  const variants = useMemo(() => {
    const fromJobs = Object.values(jobs).flatMap(
      (state) => state.variants ?? [],
    );
    return mergeVariants(projectVariants, fromJobs);
  }, [jobs, projectVariants]);

  const activeVariant =
    variants.find((variant) => variant._id === selectedVariant) ??
    variants[0] ??
    null;
  const activeSafeArea = applyBrandKit ? brandKit?.safeArea ?? null : null;

  const canvasSize = useMemo(() => {
    if (!activeVariant) {
      return { displayWidth: 640, displayHeight: 360 };
    }

    const maxLandscapeWidth = 700;
    const maxPortraitHeight = 680;

    if (activeVariant.width >= activeVariant.height) {
      const scale = maxLandscapeWidth / activeVariant.width;
      return {
        displayWidth: Math.round(activeVariant.width * scale),
        displayHeight: Math.round(activeVariant.height * scale),
      };
    }

    const scale = maxPortraitHeight / activeVariant.height;
    return {
      displayWidth: Math.round(activeVariant.width * scale),
      displayHeight: Math.round(activeVariant.height * scale),
    };
  }, [activeVariant]);

  const projectFilters = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        projectSearch.trim().length === 0 ||
        project.title.toLowerCase().includes(projectSearch.toLowerCase()) ||
        project.channelName.toLowerCase().includes(projectSearch.toLowerCase());
      const matchesStatus =
        projectStatusFilter === "all" || project.status === projectStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [projectSearch, projectStatusFilter, projects]);

  const failedJobs = useMemo(
    () => Object.values(jobs).filter((job) => job.status === "failed"),
    [jobs],
  );

  const experimentPacks = useMemo(() => {
    if (!analysis) {
      return [] as ExperimentPack[];
    }

    const hooks = analysis.analysisBrief.hooks.slice(0, 4);
    const baseTitle = analysis.videoContext.title;

    const packs: ExperimentPack[] = [];
    for (const variant of variants) {
      if (!variant.signedUrl) {
        continue;
      }

      const localHooks =
        hooks.length > 0
          ? hooks
          : [analysis.analysisBrief.topic, "Watch this before you publish"];
      for (const hook of localHooks) {
        const hookScore = scoreTextHook(hook);
        const title = `${hook} | ${baseTitle}`.slice(0, 90);
        const packScore = Number(
          (
            (variant.score.overall ?? 0.65) * 0.62 +
            hookScore * 0.22 +
            (legibilityScore ?? variant.score.readability ?? 0.68) * 0.16
          ).toFixed(2),
        );

        packs.push({
          id: `${variant._id}-${hook}`,
          variantId: variant._id,
          thumbnailUrl: variant.signedUrl,
          title,
          hook,
          score: packScore,
        });
      }
    }

    return packs.sort((a, b) => b.score - a.score).slice(0, 8);
  }, [analysis, legibilityScore, variants]);

  const performanceCoach = useMemo(() => {
    if (!activeVariant) {
      return null;
    }

    const variantQuality = activeVariant.score.overall ?? 0.65;
    const readability =
      legibilityScore ?? activeVariant.score.readability ?? 0.66;
    const score = Math.round((variantQuality * 0.6 + readability * 0.4) * 100);
    const tips: string[] = [];

    if (text.trim().length > 34) {
      tips.push(
        "Shorten headline to under 34 characters for stronger mobile readability.",
      );
    }
    if (!stroke && !shadow) {
      tips.push(
        "Enable stroke or shadow so text does not blend into the background.",
      );
    }
    if (readability < 0.55) {
      tips.push("Run Smart Placement to improve text/background contrast.");
    }
    if (
      applyBrandKit &&
      brandKit?.lockToPalette &&
      !brandKit.allowedColors.includes(normalizeHexColor(textColor))
    ) {
      tips.push("Current text color is outside locked brand palette.");
    }
    if (tips.length === 0) {
      tips.push(
        "Current setup is healthy. Run one more hook variant for A/B coverage.",
      );
    }

    return {
      score,
      tips,
    };
  }, [
    activeVariant,
    applyBrandKit,
    brandKit,
    legibilityScore,
    shadow,
    stroke,
    text,
    textColor,
  ]);

  async function runSmartPlacement(applyPlacement: boolean) {
    if (!analysis || !activeVariant) {
      return;
    }

    setError("");
    setLoading(
      applyPlacement ? "Auto-placing text..." : "Checking legibility...",
    );

    try {
      const suggestion = await apiFetch<{
        x: number;
        y: number;
        recommendedTextColor: string;
        legibilityScore: number;
        warnings: string[];
      }>(`/v1/projects/${analysis.projectId}/assist-text`, auth, {
        method: "POST",
        body: {
          variantId: activeVariant._id,
          text,
          textColor,
          textSize,
          applyBrandKit,
        },
      });

      setLegibilityScore(suggestion.legibilityScore);
      setAssistantWarnings(suggestion.warnings);

      if (applyPlacement) {
        setX(suggestion.x);
        setY(suggestion.y);
        setTextColor(normalizeHexColor(suggestion.recommendedTextColor));
      }

      setLoading("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Smart placement failed");
      setLoading("");
    }
  }

  async function finalize() {
    if (!analysis || !activeVariant) {
      return;
    }

    setLoading("Finalizing thumbnail...");
    setError("");

    try {
      const result = await apiFetch<{
        finalAssetId: string;
        signedDownloadUrl: string;
        appliedEdits?: {
          x: number;
          y: number;
          textColor: string;
          textSize: number;
          text: string;
          stroke: boolean;
          shadow: boolean;
        };
        warnings?: string[];
      }>(`/v1/projects/${analysis.projectId}/finalize`, auth, {
        method: "POST",
        idempotencyKey: nanoid(),
        body: {
          variantId: activeVariant._id,
          quality: "high",
          applyBrandKit,
          edits: { text, textColor, textSize, x, y, stroke, shadow },
        },
      });

      if (result.appliedEdits) {
        setX(result.appliedEdits.x);
        setY(result.appliedEdits.y);
        setTextColor(normalizeHexColor(result.appliedEdits.textColor));
        setTextSize(result.appliedEdits.textSize);
        setText(result.appliedEdits.text);
      }

      setFinalWarnings(result.warnings ?? []);
      setFinalUrl(result.signedDownloadUrl);
      setLoading("");
      await loadProjectList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Finalize failed");
      setLoading("");
    }
  }

  function exportExperimentPacks() {
    if (experimentPacks.length === 0) {
      return;
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      projectId: analysis?.projectId ?? null,
      packs: experimentPacks,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `experiment-packs-${Date.now()}.json`;
    anchor.click();
    URL.revokeObjectURL(href);
  }

  if (!session) {
    return (
      <Card className="max-w-md mx-auto mt-20 text-center p-10">
        <h3 className="text-xl font-bold mb-4">Welcome Back</h3>
        <p className="text-muted-foreground mb-6">
          Sign in to start creating viral thumbnails with AI.
        </p>
        <Button onClick={() => void signIn(undefined, { callbackUrl: "/dashboard" })}>
          Sign In
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      {/* Top Controls: Library & Generate */}
      <section className="flex flex-col md:flex-row gap-6 items-start">
        <ProjectLibraryPanel
          loadingMessage={loading}
          projectSearch={projectSearch}
          projectStatusFilter={projectStatusFilter}
          projects={projectFilters}
          activeProjectId={activeProjectId}
          onSearchChange={setProjectSearch}
          onStatusFilterChange={setProjectStatusFilter}
          onRefresh={loadProjectList}
          onSelectProject={loadProjectDetails}
        />

        {/* Right: Analyzer Input */}
        <div className="w-full md:w-2/3 space-y-6">
          <AnalysisInputCard
            youtubeUrl={youtubeUrl}
            format={format}
            transcriptText={transcriptText}
            transcriptFileKey={transcriptFileKey}
            loadingMessage={loading}
            error={error}
            onYoutubeUrlChange={setYoutubeUrl}
            onFormatChange={setFormat}
            onTranscriptTextChange={setTranscriptText}
            onTranscriptFileSelect={handleTranscriptFileUpload}
            onAnalyze={runAnalyze}
          />

          {/* Analysis Results */}
          {analysis && (
            <Card className="animate-in fade-in zoom-in-95 duration-300">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{analysis.videoContext.title}</CardTitle>
                    <CardDescription className="line-clamp-2 mt-1">
                      {analysis.videoContext.description}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void regenerateProject(analysis.projectId)}
                    >
                      Regenerate
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void duplicateProject(analysis.projectId)}
                    >
                      Duplicate
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <div className="p-3 bg-secondary/50 rounded-lg border border-border/50">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      Hooks
                    </h5>
                    <ul className="space-y-1">
                      {analysis.analysisBrief.hooks
                        .slice(0, 3)
                        .map((hook, i) => (
                          <li key={i} className="text-sm flex gap-2">
                            <span className="text-primary">•</span> {hook}
                          </li>
                        ))}
                    </ul>
                  </div>
                  <div className="p-3 bg-secondary/50 rounded-lg border border-border/50">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      Emotional Angles
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {analysis.analysisBrief.emotionalAngles
                        .slice(0, 4)
                        .map((angle, i) => (
                          <span
                            key={i}
                            className="text-xs px-2 py-1 bg-background rounded-md border border-border shadow-sm"
                          >
                            {angle}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                  <Button
                    size="lg"
                    data-testid="generate-concepts-button"
                    onClick={() => void generateVariants()}
                    disabled={!!loading}
                    className="w-full md:w-auto"
                  >
                    {loading === "Generating variants..."
                      ? "Generating..."
                      : "Generate Concepts"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {/* Variants & Editor */}
      {variants.length > 0 && (
        <section className="space-y-6">
          <div className="flex justify-between items-end">
            <h2 className="text-2xl font-bold font-display">
              Generated Variants
            </h2>
            {experimentPacks.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={exportExperimentPacks}
              >
                Export A/B Test Pack
              </Button>
            )}
          </div>

          {failedJobs.length > 0 && (
            <Card className="border-destructive/20 bg-destructive/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Failed Jobs</CardTitle>
                <CardDescription>
                  Retry failed generations without re-running full analysis.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {failedJobs.map((job) => (
                  <div
                    key={job.jobId}
                    className="flex items-center justify-between gap-3 rounded-md border border-border/60 bg-background/60 p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {job.conceptOverlayText ?? job.conceptId}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {job.errorCode ?? "GENERATION_FAILED"}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void retryJob(job.jobId)}
                      disabled={!!loading}
                    >
                      Retry
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {variants.map((variant) => (
              <div
                key={variant._id}
                className={cn(
                  "group relative aspect-video rounded-xl border-2 overflow-hidden cursor-pointer transition-all hover:border-primary",
                  selectedVariant === variant._id
                    ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "border-transparent",
                )}
                onClick={() => setSelectedVariant(variant._id)}
              >
                {variant.signedUrl ? (
                  <img
                    src={variant.signedUrl}
                    alt="Variant"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-secondary flex items-center justify-center flex-col gap-2">
                    <Loader2 className="animate-spin text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      Generating...
                    </span>
                  </div>
                )}

                {/* Score Badge */}
                {variant.score.overall > 0 && (
                  <div className="absolute top-2 right-2 px-2 py-1 bg-black/70 backdrop-blur rounded text-xs font-bold text-white">
                    {Math.round(variant.score.overall * 100)}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Editor Panel (Expand if selected) */}
          {activeVariant && activeVariant.signedUrl && (
            <div className="mt-8 grid lg:grid-cols-3 gap-8 animate-in slide-in-from-bottom-6 duration-500">
              {/* Canvas Area */}
              <div className="lg:col-span-2 space-y-4">
                <Card className="overflow-hidden bg-zinc-900 border-zinc-800">
                  <div className="flex justify-center p-4 md:p-8">
                    <EditorCanvas
                      imageUrl={activeVariant.signedUrl}
                      displayWidth={canvasSize.displayWidth}
                      displayHeight={canvasSize.displayHeight}
                      imageWidth={activeVariant.width}
                      imageHeight={activeVariant.height}
                      text={text}
                      color={textColor}
                      size={textSize}
                      x={x}
                      y={y}
                      stroke={stroke}
                      shadow={shadow}
                      safeArea={activeSafeArea}
                      onPositionChange={(pos) => {
                        setX(pos.x);
                        setY(pos.y);
                      }}
                    />
                  </div>
                </Card>

                {/* Performance Coach */}
                {performanceCoach && (
                  <Card className="bg-gradient-to-br from-indigo-900/20 to-purple-900/20 border-primary/20">
                    <CardContent className="p-4 flex items-start gap-4">
                      <div className="flex-shrink-0 flex flex-col items-center justify-center w-16 h-16 rounded-full bg-background border-4 border-primary/30">
                        <span className="text-xl font-bold text-primary">
                          {performanceCoach.score}
                        </span>
                      </div>
                      <div>
                        <h5 className="font-bold text-foreground mb-1">
                          Performance Coach
                        </h5>
                        <div className="space-y-1">
                          {performanceCoach.tips.map((tip, i) => (
                            <p
                              key={i}
                              className="text-sm text-muted-foreground flex gap-2 items-start"
                            >
                              <span className="text-primary mt-1">✓</span> {tip}
                            </p>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Controls Sidepanel */}
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Edit Thumbnail</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="space-y-2">
                      <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Overlay Text
                      </label>
                      <textarea
                        className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          Size
                        </label>
                        <Input
                          type="number"
                          value={textSize}
                          onChange={(e) => setTextSize(Number(e.target.value))}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          Color
                        </label>
                        <div className="flex gap-2 items-center">
                          <Input
                            type="color"
                            value={textColor}
                            onChange={(e) => setTextColor(e.target.value)}
                            className="w-10 h-10 p-1 cursor-pointer"
                          />
                          <Input
                            type="text"
                            value={textColor}
                            onChange={(e) => setTextColor(e.target.value)}
                            className="flex-1"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant={applyBrandKit ? "default" : "outline"}
                        size="sm"
                        onClick={() => setApplyBrandKit((prev) => !prev)}
                      >
                        Brand Kit {applyBrandKit ? "On" : "Off"}
                      </Button>
                      <Button
                        variant={stroke ? "default" : "outline"}
                        size="sm"
                        onClick={() => setStroke(!stroke)}
                      >
                        Stroke
                      </Button>
                      <Button
                        variant={shadow ? "default" : "outline"}
                        size="sm"
                        onClick={() => setShadow(!shadow)}
                      >
                        Shadow
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void runSmartPlacement(true)}
                        disabled={!!loading}
                      >
                        Magic Fix ✨
                      </Button>
                    </div>

                    {assistantWarnings.length > 0 ? (
                      <div className="rounded-md border border-yellow-500/20 bg-yellow-500/10 p-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-yellow-400">
                          Smart Placement Notes
                        </p>
                        <ul className="mt-2 space-y-1">
                          {assistantWarnings.map((warning) => (
                            <li
                              key={warning}
                              className="text-xs text-yellow-200/90"
                            >
                              {warning}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div className="pt-4 border-t border-border">
                      <Button
                        className="w-full"
                        size="lg"
                        data-testid="finalize-button"
                        onClick={() => void finalize()}
                        disabled={!!loading}
                      >
                        {loading === "Finalizing thumbnail..." ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        Finalize & Export
                      </Button>
                    </div>

                    {finalUrl && (
                      <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20 text-center animate-in zoom-in">
                        <h5 className="font-bold text-green-500 mb-2">
                          Export Ready!
                        </h5>
                        <a
                          href={finalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="final-download-link"
                          className="block w-full"
                        >
                          <Button variant="outline" className="w-full">
                            Download High-Res
                          </Button>
                        </a>
                        {finalWarnings.length > 0 ? (
                          <ul className="mt-3 space-y-1 text-left">
                            {finalWarnings.map((warning) => (
                              <li
                                key={warning}
                                className="text-xs text-yellow-200/90"
                              >
                                {warning}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
