import { LoginForm } from "@/components/login-form";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { hasGoogleAuth, isDemoAuthEnabled } from "@/lib/runtime";

export default function LoginPage() {
  const googleEnabled = hasGoogleAuth();
  const demoEnabled = isDemoAuthEnabled();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4 text-foreground selection:bg-primary selection:text-primary-foreground">
      {/* Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>

      {/* Animated Gradients */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/20 blur-[120px] rounded-full pointer-events-none opacity-40 mix-blend-screen animate-pulse-slow" />
      <div className="absolute bottom-0 right-0 w-[800px] h-[600px] bg-purple-500/10 blur-[130px] rounded-full pointer-events-none opacity-30" />

      {/* Brand Header */}
      <Link
        href="/"
        className="mb-8 z-10 flex flex-col items-center gap-2 group"
      >
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white shadow-xl shadow-primary/20 group-hover:scale-105 transition-transform duration-300">
          <Sparkles className="h-6 w-6" />
        </div>
        <span className="font-display text-2xl font-bold tracking-wide uppercase">
          Thumbnail AI
        </span>
      </Link>

      <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-500 z-10">
        <LoginForm demoEnabled={demoEnabled} googleEnabled={googleEnabled} />

        <p className="mt-8 text-center text-xs text-muted-foreground">
          By continuing, you agree to our{" "}
          <Link
            href="#"
            className="underline hover:text-primary transition-colors"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="#"
            className="underline hover:text-primary transition-colors"
          >
            Privacy Policy
          </Link>
          .
        </p>

        <p className="mt-4 text-center text-xs text-muted-foreground/50">
          &copy; {new Date().getFullYear()} AI Thumbnail Studio. All rights
          reserved.
        </p>
      </div>
    </div>
  );
}
