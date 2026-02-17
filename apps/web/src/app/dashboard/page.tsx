import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AuthControls } from "@/components/auth-controls";
import { DashboardClient } from "@/components/dashboard-client";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_right,_#f6c76f_0%,_#f2f1eb_28%,_#e8e7df_72%)] px-6 py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex items-center justify-between rounded-2xl border border-ink/15 bg-white/90 p-5 shadow-card backdrop-blur">
          <div>
            <h1 className="font-display text-3xl uppercase tracking-wide text-ink">AI Thumbnail Studio</h1>
            <p className="text-sm text-ink/70">Gemini strategy + Nano Banana image generation + R2 storage</p>
          </div>
          <AuthControls />
        </header>

        {!session ? <p className="text-sm text-ink/70">Please sign in to use the generator.</p> : null}
        <DashboardClient />
      </div>
    </main>
  );
}
