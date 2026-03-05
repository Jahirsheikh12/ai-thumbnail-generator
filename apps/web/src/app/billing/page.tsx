import Link from "next/link";
import { ArrowRight, CreditCard, Layers3, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const billingCards = [
  {
    title: "Demo Runtime",
    description: "Local-only mode for UI checks, E2E rehearsal, and route validation.",
    accent: "border-cyan-400/30 bg-cyan-400/10",
  },
  {
    title: "Live Runtime",
    description: "Production path backed by real providers, storage, auth, and generation services.",
    accent: "border-primary/30 bg-primary/10",
  },
  {
    title: "Rollout Discipline",
    description: "Only expose monetized claims once billing, quotas, and entitlements exist end-to-end.",
    accent: "border-white/10 bg-white/[0.04]",
  },
];

export default function BillingPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-12 text-foreground">
      <div className="mx-auto max-w-6xl space-y-10">
        <section className="rounded-[30px] border border-white/10 bg-[linear-gradient(135deg,rgba(225,245,73,0.16),rgba(255,255,255,0.03)),radial-gradient(circle_at_bottom_left,rgba(0,229,255,0.18),transparent_34%)] p-8 shadow-[0_20px_80px_rgba(0,0,0,0.35)] md:p-12">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl space-y-4">
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-black/30 px-4 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
                <CreditCard className="h-4 w-4" /> Billing Guide
              </p>
              <h1 className="font-display text-4xl font-black uppercase tracking-[0.08em] text-white md:text-6xl">
                Ship Accurate Commercial Messaging
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
                The landing page no longer promises purchase flows that do not exist.
                This route explains the current state of access instead of sending users to dead buttons.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/dashboard">
                  Open Studio <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/help">Setup Guide</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {billingCards.map((card) => (
            <Card key={card.title} className={card.accent}>
              <CardHeader>
                <CardTitle>{card.title}</CardTitle>
                <CardDescription>{card.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </section>

        <section className="grid gap-6 md:grid-cols-[0.95fr_1.05fr]">
          <Card className="bg-white/[0.03]">
            <CardHeader>
              <CardTitle>Current State</CardTitle>
              <CardDescription>
                Access is product-led today. Monetization claims should lag reality, not the other way around.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
              <p>
                The studio currently supports demo runtime for local validation and live runtime for configured teams.
                If you later add Stripe, quota enforcement, and plan entitlements, this page becomes the natural handoff.
              </p>
              <p>
                Until then, pricing cards should behave like product guidance, not fictional checkout flows.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-black/40">
            <CardHeader>
              <CardTitle>What To Add Before Real Billing</CardTitle>
              <CardDescription>
                These are the missing pieces required before subscription copy should be treated as operational.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 text-sm text-muted-foreground">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <Layers3 className="h-5 w-5 text-primary" />
                <p className="mt-3 font-semibold text-white">Entitlements</p>
                <p className="mt-2">Map plans to credits, exports, and feature gates.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <Sparkles className="h-5 w-5 text-cyan-300" />
                <p className="mt-3 font-semibold text-white">Checkout</p>
                <p className="mt-2">Create a real purchase and renewal workflow.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <Layers3 className="h-5 w-5 text-primary" />
                <p className="mt-3 font-semibold text-white">Usage Tracking</p>
                <p className="mt-2">Expose accurate quotas and current consumption in the UI.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <Sparkles className="h-5 w-5 text-cyan-300" />
                <p className="mt-3 font-semibold text-white">Receipts & Support</p>
                <p className="mt-2">Provide invoices, receipts, and billing escalation paths.</p>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
