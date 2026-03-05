import Link from "next/link";
import { ArrowRight, Headphones, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const supportTracks = [
  {
    title: "Launch Checklist",
    description: "Verify auth, API base URL, demo mode, and provider configuration before sharing the studio.",
  },
  {
    title: "Thumbnail Workflow",
    description: "Analyze a video, generate concept variants, apply smart placement, and finalize the export.",
  },
  {
    title: "Deployment Notes",
    description: "Convex, Inngest, R2, and OAuth setup live together here so operational gaps stay visible.",
  },
];

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-12 text-foreground">
      <div className="mx-auto max-w-6xl space-y-10">
        <section className="rounded-[28px] border border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(225,245,73,0.2),transparent_30%),linear-gradient(135deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-8 shadow-[0_20px_80px_rgba(0,0,0,0.35)] md:p-12">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl space-y-4">
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
                <Headphones className="h-4 w-4" /> Support Center
              </p>
              <h1 className="font-display text-4xl font-black uppercase tracking-[0.08em] text-white md:text-6xl">
                Run The Studio Without Guesswork
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
                This page replaces the dead help route with an actual support hub:
                where setup expectations, launch checks, and operating guidance sit
                in one place.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/dashboard">
                  Open Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/billing">Billing Guide</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {supportTracks.map((track) => (
            <Card key={track.title} className="bg-white/[0.03]">
              <CardHeader>
                <CardTitle>{track.title}</CardTitle>
                <CardDescription>{track.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </section>

        <section id="support" className="grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
          <Card className="bg-white/[0.03]">
            <CardHeader>
              <CardTitle>Operational Guidance</CardTitle>
              <CardDescription>
                Use demo mode for local product checks. Use live mode only after
                OAuth, Convex, R2, and generation providers are wired.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
              <p>
                Demo mode is intended for UI review, smoke tests, and local end-to-end
                rehearsal. It generates deterministic local assets and keeps project data
                in a process-local store.
              </p>
              <p>
                Live mode should be used for real customer workflows. That means Google OAuth,
                Convex persistence, Cloudflare R2, Inngest, YouTube Data API, OpenRouter, and
                the image generator are all configured and reachable.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-black/40">
            <CardHeader>
              <CardTitle>Escalation Path</CardTitle>
              <CardDescription>
                Where to go next when the studio is not behaving as expected.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="font-semibold uppercase tracking-[0.16em] text-white">
                  1. Verify Runtime Mode
                </p>
                <p className="mt-2">Check whether you intended to run the studio in demo or live mode.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="font-semibold uppercase tracking-[0.16em] text-white">
                  2. Check Provider Setup
                </p>
                <p className="mt-2">Missing OAuth, Convex, or R2 credentials will block the live path.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="font-semibold uppercase tracking-[0.16em] text-white">
                  3. Re-run Smoke Test
                </p>
                <p className="mt-2">Use the new E2E smoke test after any auth or workflow changes.</p>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="rounded-[28px] border border-white/10 bg-white/[0.03] p-8 text-sm text-muted-foreground">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />
            <p>
              Functional support pages are now part of the shipped app, not dead-end placeholders.
              Billing and help links intentionally resolve to first-party routes.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
