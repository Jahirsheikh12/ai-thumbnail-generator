"use client";

import { signIn, signOut, useSession } from "next-auth/react";

export function AuthControls() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div className="text-sm text-ink/70">Checking session...</div>;
  }

  if (!session) {
    return (
      <button
        onClick={() => signIn("google")}
        className="rounded-lg bg-ink px-5 py-2 text-sm font-semibold text-cloud"
      >
        Sign in with Google
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-ink/80">{session.user.email}</span>
      <button
        onClick={() => signOut()}
        className="rounded-lg border border-ink/20 px-4 py-2 text-sm font-semibold text-ink"
      >
        Sign out
      </button>
    </div>
  );
}
