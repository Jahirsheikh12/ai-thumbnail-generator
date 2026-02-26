import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { DashboardClient } from "@/components/dashboard-client";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="md:pl-64 flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 p-6 pt-20">
          <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500">
            {!session ? (
              <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive mb-6">
                <p className="text-sm font-semibold">Authentication Required</p>
                <p className="text-sm">
                  Please sign in to use the generator features.
                </p>
              </div>
            ) : null}

            <DashboardClient />
          </div>
        </main>
      </div>
    </div>
  );
}
