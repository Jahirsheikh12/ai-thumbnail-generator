import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { DashboardClient } from "@/components/dashboard-client";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  return (
    <>
      {!session ? (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive mb-6">
          <p className="text-sm font-semibold">Authentication Required</p>
          <p className="text-sm">
            Please sign in to use the generator features.
          </p>
        </div>
      ) : null}

      <DashboardClient />
    </>
  );
}
