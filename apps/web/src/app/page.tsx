import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[linear-gradient(120deg,_#f2f1eb,_#f7d9b2,_#f0e6c7)] px-6 py-16">
      <div className="mx-auto max-w-5xl">
        <div className="rounded-3xl border border-ink/20 bg-white/80 p-10 shadow-card backdrop-blur">
          <p className="font-display text-lg uppercase tracking-[0.22em] text-ember">Launch Faster</p>
          <h1 className="mt-3 font-display text-6xl uppercase leading-[0.9] text-ink md:text-8xl">AI Thumbnail Studio</h1>
          <p className="mt-6 max-w-2xl text-lg text-ink/80">
            Create click-ready thumbnails for long-form videos and Shorts concepts. The app analyzes YouTube context,
            generates ranked variants, and lets you finalize a high-quality export.
          </p>
          <div className="mt-8 flex gap-3">
            <Link href="/dashboard" className="rounded-xl bg-ink px-5 py-3 font-semibold text-cloud">
              Open Dashboard
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
