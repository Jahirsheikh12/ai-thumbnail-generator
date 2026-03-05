"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowRight, LockKeyhole, Orbit } from "lucide-react";

type LoginFormProps = {
  demoEnabled: boolean;
  googleEnabled: boolean;
};

export function LoginForm({ demoEnabled, googleEnabled }: LoginFormProps) {
  return (
    <Card className="w-full border-border/50 bg-card/50 backdrop-blur-xl shadow-2xl overflow-hidden relative group">
      {/* Card Glow Effect */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />

      <CardHeader className="text-center pb-2 pt-8">
        <CardTitle className="text-3xl font-display tracking-tight text-white">
          Welcome
        </CardTitle>
        <CardDescription className="text-muted-foreground text-base mt-2">
          Sign in or create an account to start generating viral thumbnails.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-8 pb-8 px-8 space-y-4">
        {googleEnabled ? (
          <Button
            size="lg"
            variant="outline"
            data-testid="google-login-button"
            className="w-full h-12 relative overflow-hidden bg-white text-black hover:bg-gray-100 border-none font-bold text-base transition-all duration-200 hover:scale-[1.02]"
            onClick={() => void signIn("google", { callbackUrl: "/dashboard" })}
          >
            <svg
              className="mr-3 h-5 w-5"
              aria-hidden="true"
              focusable="false"
              data-prefix="fab"
              data-icon="google"
              role="img"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 488 512"
            >
              <path
                fill="currentColor"
                d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"
              ></path>
            </svg>
            Continue with Google
          </Button>
        ) : null}

        {googleEnabled && demoEnabled ? (
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/50" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or</span>
            </div>
          </div>
        ) : null}

        {demoEnabled ? (
          <Button
            size="lg"
            variant="secondary"
            data-testid="demo-login-button"
            className="w-full h-12 font-bold text-base"
            onClick={() =>
              void signIn("credentials", {
                callbackUrl: "/dashboard",
                intent: "demo-access",
              })
            }
          >
            <Orbit className="mr-3 h-5 w-5" />
            Enter Demo Workspace
          </Button>
        ) : null}

        {demoEnabled ? (
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-4 text-sm text-cyan-100">
            <div className="flex items-center gap-2 font-semibold uppercase tracking-[0.18em] text-cyan-300">
              <LockKeyhole className="h-4 w-4" />
              Local Demo Runtime
            </div>
            <p className="mt-2 leading-relaxed text-cyan-100/85">
              This workspace runs against a deterministic local demo backend so
              you can analyze, generate, and finalize without third-party
              credentials.
            </p>
          </div>
        ) : null}

        {!googleEnabled && !demoEnabled ? (
          <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
            <p className="font-semibold uppercase tracking-[0.16em]">
              Authentication Unavailable
            </p>
            <p className="mt-2">
              Configure Google OAuth or enable demo runtime to sign in.
            </p>
          </div>
        ) : null}

        <div className="flex items-center justify-between border-t border-border/40 pt-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">
          <span>Studio Access</span>
          <span className="inline-flex items-center gap-1">
            Secure session <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
