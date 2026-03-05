import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { DashboardClient } from "@/components/dashboard-client";

export default async function DashboardProjectsPage() {
  const session = await getServerSession(authOptions);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-primary">
          Project Library
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold uppercase tracking-[0.08em] text-white">
          Manage Existing Runs
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Browse prior analyses, regenerate promising concepts, and finalize the
          variants that already have momentum.
        </p>
      </div>

      {!session ? (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          <p className="text-sm font-semibold">Authentication Required</p>
          <p className="text-sm">Please sign in to access the project library.</p>
        </div>
      ) : null}

      <DashboardClient />
    </div>
  );
}
