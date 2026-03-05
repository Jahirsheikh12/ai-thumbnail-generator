"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Zap,
  Image as ImageIcon,
  Youtube,
  Twitch,
  Trophy,
  Layout,
  Wand2,
  Upload,
  Terminal
} from "lucide-react";
import { useRef } from "react";

// Brutalist Marquee
const Marquee = () => (
  <div className="w-full bg-primary text-primary-foreground py-2 overflow-hidden flex whitespace-nowrap border-b-2 border-primary-foreground">
    <motion.div
      className="flex gap-8 font-display font-bold uppercase tracking-widest text-sm"
      animate={{ x: [0, -1000] }}
      transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
    >
      {[...Array(10)].map((_, i) => (
        <div key={i} className="flex items-center gap-8">
          <span>AI THUMBNAIL GENERATOR ONLINE</span>
          <span className="w-2 h-2 bg-primary-foreground border border-primary-foreground"></span>
          <span>10X YOUR CLICK-THROUGH RATE</span>
          <span className="w-2 h-2 bg-primary-foreground border border-primary-foreground"></span>
          <span>SYSTEM ACTIVATED</span>
          <span className="w-2 h-2 bg-primary-foreground border border-primary-foreground"></span>
        </div>
      ))}
    </motion.div>
  </div>
);

export default function HomePage() {
  const containerRef = useRef(null);

  return (
    <main
      ref={containerRef}
      className="min-h-screen relative bg-background text-foreground selection:bg-primary selection:text-primary-foreground"
    >
      {/* Mesh Noise Overlay */}
      <div className="fixed inset-0 mesh-noise z-50 mix-blend-overlay"></div>

      <Marquee />

      {/* Navigation */}
      <nav className="w-full z-40 bg-background border-b-2 border-border relative">
        <div className="container flex h-20 items-center justify-between">
          <Link href="/" className="flex items-center gap-4 group">
            <div className="w-10 h-10 bg-primary flex items-center justify-center border-2 border-foreground group-hover:-translate-y-1 transition-transform">
              <Terminal className="h-6 w-6 text-primary-foreground" />
            </div>
            <span className="font-display text-3xl font-black tracking-tighter uppercase">
              Thumb<span className="text-primary">Sync</span>
            </span>
          </Link>
          <div className="flex gap-6 items-center">
            <Link
              href="/login"
              className="hidden sm:block text-sm font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
            >
              Sign In
            </Link>
            <Link href="/dashboard">
              <button className="bg-primary text-primary-foreground font-bold uppercase tracking-widest border-2 border-foreground shadow-[4px_4px_0px_0px_hsl(var(--foreground))] hover:shadow-[6px_6px_0px_0px_hsl(var(--foreground))] hover:-translate-y-0.5 hover:-translate-x-0.5 transition-transform px-6 py-2 active:shadow-none active:translate-x-1 active:translate-y-1 text-sm">
                Open Dashboard
              </button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      {/* Split-Screen Hero Section v3 */}
      <section className="relative min-h-[90vh] flex flex-col lg:flex-row overflow-hidden border-b-2 border-border">
        {/* Left Side - Copy & CTA */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center px-6 lg:px-20 py-24 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex max-w-fit bg-muted/30 border border-border px-4 py-2 font-mono text-xs uppercase tracking-widest text-primary mb-8 items-center gap-3"
          >
            <span className="w-2 h-2 bg-primary animate-pulse border border-primary-foreground"></span>
            Studio Status: Online
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="font-display text-6xl md:text-8xl lg:text-[110px] font-black uppercase leading-[0.85] tracking-tighter text-foreground mb-8 text-shadow-brutal"
          >
            GENERATE <br />
            VIRAL{" "}
            <span className="text-primary tracking-tighter">THUMBNAILS</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="max-w-xl text-lg md:text-xl text-muted-foreground font-medium leading-relaxed mb-12 border-l-4 border-primary pl-6 py-2 bg-background border-t-2 border-r-2 border-b-2"
          >
            The world's first AI engineered specifically to design
            high-converting YouTube and TikTok thumbnails. Stop guessing, start
            attracting clicks.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-6 w-full sm:w-auto mt-auto lg:mt-0"
          >
            <Link href="/dashboard" className="w-full sm:w-auto">
              <button className="brutalist-button w-full sm:w-auto flex items-center justify-center gap-3 text-lg py-5 px-10">
                Open Studio <ArrowRight className="w-6 h-6" />
              </button>
            </Link>
          </motion.div>
        </div>

        {/* Right Side - Solid Product Container */}
        <div className="w-full lg:w-1/2 bg-primary border-t-4 lg:border-t-0 lg:border-l-4 border-foreground relative flex items-center justify-center p-8 lg:p-20 overflow-hidden">
          {/* Decorative Background Pattern */}
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg, #000 25%, transparent 25%, transparent 75%, #000 75%, #000), repeating-linear-gradient(45deg, #000 25%, #000 25%, #000 75%, transparent 75%, transparent)",
              backgroundPosition: "0 0, 10px 10px",
              backgroundSize: "20px 20px",
            }}
          ></div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="w-full max-w-2xl aspect-square lg:aspect-video bg-background border-4 border-foreground shadow-[16px_16px_0px_0px_hsl(var(--foreground))] relative flex flex-col z-20 group hover:-translate-y-2 hover:-translate-x-2 hover:shadow-[24px_24px_0px_0px_hsl(var(--foreground))] transition-all duration-300"
          >
            {/* Window Top Bar */}
            <div className="h-12 border-b-4 border-foreground bg-muted flex items-center px-4 justify-between">
              <div className="flex gap-2">
                <div className="w-4 h-4 bg-background border-2 border-foreground rounded-none"></div>
                <div className="w-4 h-4 bg-background border-2 border-foreground rounded-none"></div>
                <div className="w-4 h-4 bg-background border-2 border-foreground rounded-none"></div>
              </div>
              <span className="font-mono text-xs font-bold text-foreground tracking-widest uppercase">
                Render_Engine_Output.webp
              </span>
            </div>

            {/* Window Content */}
            <div className="flex-1 bg-card relative overflow-hidden flex flex-col items-center justify-center">
              <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSIjRjBGMEYwIiBmaWxsLW9wYWNpdHk9IjAuMDUiPjwvcmVjdD4KPHBhdGggZD0iTTAgMEw4IDhaTTAgOEw4IDBaIiBzdHJva2U9IiNGMEYwRjAiIHN0cm9rZS1vcGFjaXR5PSIwLjEiIHN0cm9rZS13aWR0aD0iMSI+PC9wYXRoPgo8L3N2Zz4=')] opacity-30 z-0"></div>

              <ImageIcon className="w-20 h-20 text-muted-foreground mb-6 z-10 group-hover:text-primary transition-colors duration-300" />
              <h3 className="text-2xl md:text-4xl font-display font-black text-foreground z-10 tracking-tighter uppercase mb-4 text-center px-4">
                Generated <br className="md:hidden" /> Thumbnail Asset
              </h3>
              <div className="bg-primary text-primary-foreground font-mono font-bold px-4 py-2 border-2 border-foreground z-10 shadow-[4px_4px_0px_0px_hsl(var(--foreground))]">
                Predicted CTR: 14.8%
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Brands Banner */}
      <section className="py-6 border-b-2 border-border bg-primary text-primary-foreground">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-8">
          <p className="text-sm font-bold uppercase tracking-[0.2em] opacity-80 shrink-0 border-r-2 border-primary-foreground/30 pr-8 hidden md:block">
            Target Platforms
          </p>
          <div className="flex justify-around w-full items-center opacity-90 transition-all duration-500">
            <Youtube className="w-8 h-8 md:w-10 md:h-10 hover:scale-110 transition-all cursor-pointer" />
            <Twitch className="w-8 h-8 md:w-10 md:h-10 hover:scale-110 transition-all cursor-pointer" />
            <div className="text-xl md:text-3xl font-display font-black tracking-widest hover:scale-110 transition-all cursor-pointer">
              TIKTOK
            </div>
            <div className="text-xl md:text-3xl font-display font-black tracking-widest hover:scale-110 transition-all cursor-pointer">
              SHORTS
            </div>
          </div>
        </div>
      </section>

      {/* How it Works - Brutalist Grid Layout */}
      <section
        id="how-it-works"
        className="py-24 relative bg-background border-b-2 border-border"
      >
        <div className="container">
          <div className="flex flex-col md:flex-row justify-between items-end mb-16 pb-8 border-b-4 border-foreground">
            <h2 className="text-5xl md:text-8xl font-display font-black uppercase leading-[0.9] text-foreground tracking-tighter">
              HOW_IT_<span className="text-primary">WORKS</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-sm text-right font-mono hidden md:block border-l-2 border-border pl-6">
              Idea generation, image rendering, and text layout protocol.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Step 1 */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="brutalist-panel-alt p-8 flex flex-col bg-card"
            >
              <div className="flex justify-between items-start mb-12 border-b-2 border-border pb-6">
                <div className="w-16 h-16 bg-muted border-2 border-border flex items-center justify-center">
                  <Upload className="w-8 h-8 text-foreground" />
                </div>
                <div className="text-6xl font-display font-black text-muted-foreground/30">
                  01
                </div>
              </div>
              <h3 className="text-2xl font-black uppercase mb-4 tracking-tighter text-foreground">
                Describe
              </h3>
              <p className="text-muted-foreground font-medium leading-relaxed font-mono text-sm">
                Describe your video concept. Our AI immediately creates a
                compelling visual hook and suggests high-impact text overlays.
              </p>
            </motion.div>

            {/* Step 2 */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="brutalist-panel bg-primary text-primary-foreground p-8 flex flex-col relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSIjMDAwIiBmaWxsLW9wYWNpdHk9IjAuMDUiPjwvcmVjdD4KPHBhdGggZD0iTTAgMEw4IDhaTTAgOEw4IDBaIiBzdHJva2U9IiMwMDAiIHN0cm9rZS1vcGFjaXR5PSIwLjEiIHN0cm9rZS13aWR0aD0iMSI+PC9wYXRoPgo8L3N2Zz4=')] opacity-20 pointer-events-none"></div>
              <div className="flex justify-between items-start mb-12 relative z-10 border-b-2 border-primary-foreground/30 pb-6">
                <div className="w-16 h-16 bg-primary-foreground border-2 border-primary-foreground flex items-center justify-center">
                  <Wand2 className="w-8 h-8 text-primary" />
                </div>
                <div className="text-6xl font-display font-black text-primary-foreground/30">
                  02
                </div>
              </div>
              <h3 className="text-2xl font-black uppercase mb-4 tracking-tighter relative z-10">
                Generate
              </h3>
              <p className="opacity-90 font-medium leading-relaxed font-mono text-sm relative z-10">
                Using OpenRouter-backed AI strategy and state-of-the-art image
                diffusion, the studio generates incredible character, gaming,
                or IRL thumbnail assets.
              </p>
            </motion.div>

            {/* Step 3 */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="brutalist-panel-alt p-8 flex flex-col bg-card"
            >
              <div className="flex justify-between items-start mb-12 border-b-2 border-border pb-6">
                <div className="w-16 h-16 bg-muted border-2 border-border flex items-center justify-center">
                  <Layout className="w-8 h-8 text-foreground" />
                </div>
                <div className="text-6xl font-display font-black text-muted-foreground/30">
                  03
                </div>
              </div>
              <h3 className="text-2xl font-black uppercase mb-4 tracking-tighter text-foreground">
                Polish
              </h3>
              <p className="text-muted-foreground font-medium leading-relaxed font-mono text-sm">
                Dial in overlay text, safe-area placement, and brand-approved
                contrast before exporting a polished final thumbnail.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-24 bg-card relative z-20 border-b-2 border-border">
        <div className="container relative z-10">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-0 border-2 border-border bg-background">
            {[
              {
                icon: Zap,
                title: "OpenRouter Strategy",
                desc: "Creative analysis and hook generation tuned for truthful CTR gains.",
              },
              {
                icon: ImageIcon,
                title: "HD Final Exports",
                desc: "Generate medium and high-quality outputs for publish-ready thumbnails.",
              },
              {
                icon: Trophy,
                title: "Experiment Packs",
                desc: "Export ranked title-and-thumbnail combos for quick creative review.",
              },
            ].map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`p-10 border-border ${i !== 2 ? "border-b-2 md:border-b-0 md:border-r-2" : ""} ${i === 1 ? "lg:border-r-2 lg:border-b-0" : ""} hover:bg-muted/50 transition-colors group cursor-crosshair`}
              >
                <div className="mb-8 p-4 bg-muted inline-block border-2 border-border group-hover:-translate-y-2 group-hover:bg-foreground group-hover:border-foreground transition-all">
                  <f.icon className="w-8 h-8 text-foreground group-hover:text-background" />
                </div>
                <h3 className="text-2xl font-display uppercase font-black tracking-tighter mb-4 text-foreground">
                  {f.title}
                </h3>
                <p className="text-muted-foreground font-mono text-sm">
                  {f.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section - Brutalist Tiers */}
      <section
        className="py-24 bg-background relative z-20 border-b-2 border-border"
        id="pricing"
      >
        <div className="container relative z-10">
          <div className="mb-16 pb-8 border-b-4 border-foreground text-center flex flex-col items-center">
            <h2 className="text-5xl md:text-8xl font-display font-black uppercase leading-[0.9] text-foreground tracking-tighter">
              ACCESS_<span className="text-primary">MODES</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl text-center font-mono mt-6">
              Choose the path that matches the current state of your setup:
              local demo, configured live runtime, or commercial rollout prep.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Local Demo */}
            <div className="brutalist-panel-alt p-8 flex flex-col bg-card hover:-translate-y-2 transition-transform duration-300 relative group">
              <div className="border-b-2 border-border pb-6 mb-6">
                <h3 className="text-2xl font-black uppercase tracking-tighter text-foreground mb-2">
                  Local Demo
                </h3>
                <div className="font-display text-5xl font-black text-foreground">
                  READY
                </div>
              </div>
              <ul className="flex-1 space-y-4 font-mono text-sm mb-8">
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-foreground" /> No third-party
                  credentials required
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-foreground" /> Deterministic local
                  analyze, generate, finalize flow
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-foreground" /> Best for smoke
                  tests, UI review, and route validation
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-foreground" /> Includes demo auth
                  access for local rehearsal
                </li>
              </ul>
              <Link href="/login" className="w-full">
                <button className="w-full bg-muted text-foreground border-2 border-border py-4 font-bold uppercase tracking-widest hover:bg-foreground hover:text-background transition-colors">
                  Start Demo
                </button>
              </Link>
            </div>

            {/* Live Runtime */}
            <div className="brutalist-panel bg-primary p-8 flex flex-col text-primary-foreground transform md:-translate-y-4 hover:-translate-y-6 transition-transform duration-300 relative">
              <div className="absolute top-0 right-0 bg-foreground text-background font-mono text-xs font-bold px-3 py-1 uppercase tracking-widest border-b-2 border-l-2 border-primary-foreground">
                Recommended
              </div>
              <div className="border-b-2 border-primary-foreground/30 pb-6 mb-6">
                <h3 className="text-2xl font-black uppercase tracking-tighter mb-2">
                  Live Runtime
                </h3>
                <div className="font-display text-5xl font-black">CONFIGURE</div>
              </div>
              <ul className="flex-1 space-y-4 font-mono text-sm mb-8">
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-primary-foreground" /> Google
                  OAuth, Convex, R2, and Inngest aware
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-primary-foreground" /> Uses
                  provider-backed analysis and image generation
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-primary-foreground" /> Persists
                  projects, variants, and finals outside local memory
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-primary-foreground" /> Intended
                  for real creator workflows
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-primary-foreground" /> Setup path
                  documented in the help guide
                </li>
              </ul>
              <Link href="/help" className="w-full">
                <button className="w-full bg-primary-foreground text-primary border-2 border-primary-foreground py-4 font-bold uppercase tracking-widest hover:bg-transparent hover:text-primary-foreground transition-colors">
                  Setup Live Mode
                </button>
              </Link>
            </div>

            {/* Commercial Rollout */}
            <div className="brutalist-panel-alt p-8 flex flex-col bg-card hover:-translate-y-2 transition-transform duration-300 relative">
              <div className="border-b-2 border-border pb-6 mb-6">
                <h3 className="text-2xl font-black uppercase tracking-tighter text-foreground mb-2">
                  Rollout
                </h3>
                <div className="font-display text-5xl font-black text-foreground">PLAN</div>
              </div>
              <ul className="flex-1 space-y-4 font-mono text-sm mb-8">
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-foreground" /> Align monetization
                  copy with actual billing capability
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-foreground" /> Add entitlements,
                  quotas, and receipts before public pricing
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-foreground" /> Replace fictional
                  checkout buttons with real purchase flows
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-foreground" /> Expose accurate
                  usage metrics inside the product
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-foreground" /> Use the billing
                  guide as the rollout brief
                </li>
              </ul>
              <Link href="/billing" className="w-full">
                <button className="w-full bg-background text-foreground border-2 border-foreground py-4 font-bold uppercase tracking-widest hover:bg-foreground hover:text-background transition-colors">
                  Billing Guide
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <footer className="relative py-24 bg-background overflow-hidden">
        <div className="container relative z-10 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="border-8 border-foreground p-12 md:p-24 bg-primary relative w-full max-w-5xl group hover:bg-foreground hover:border-primary transition-colors duration-500"
          >
            {/* decorative corner accents */}
            <div className="absolute top-0 left-0 w-8 h-8 border-b-4 border-r-4 border-background pointer-events-none group-hover:border-primary transition-colors"></div>
            <div className="absolute top-0 right-0 w-8 h-8 border-b-4 border-l-4 border-background pointer-events-none group-hover:border-primary transition-colors"></div>
            <div className="absolute bottom-0 left-0 w-8 h-8 border-t-4 border-r-4 border-background pointer-events-none group-hover:border-primary transition-colors"></div>
            <div className="absolute bottom-0 right-0 w-8 h-8 border-t-4 border-l-4 border-background pointer-events-none group-hover:border-primary transition-colors"></div>

            <h2 className="text-6xl md:text-8xl lg:text-9xl font-display font-black uppercase text-primary-foreground tracking-tighter leading-none mb-8">
              START GENERATING
            </h2>
            <p className="text-xl text-primary-foreground/80 font-mono max-w-2xl mx-auto mb-12">
              Stop struggling with Photoshop. Empower your content with
              artificial intelligence today. Generate your first high-converting
              thumbnail now.
            </p>
            <Link href="/dashboard">
              <button className="bg-background text-foreground text-2xl font-black py-6 px-12 border-4 border-background hover:bg-foreground hover:text-background transition-colors uppercase tracking-widest inline-flex items-center gap-4 group-hover:border-foreground">
                Launch Studio{" "}
                <ArrowRight className="w-8 h-8 group-hover:translate-x-2 transition-transform" />
              </button>
            </Link>
          </motion.div>

          <div className="mt-20 w-full flex justify-between items-center border-t-2 border-border pt-8 text-sm font-bold font-mono text-muted-foreground uppercase tracking-widest">
            <div>© 2026 THUMBSYNC OP.</div>
            <div className="flex gap-8">
              <Link
                href="/help"
                className="hover:text-foreground hover:underline transition-colors"
              >
                Help
              </Link>
              <Link
                href="/billing"
                className="hover:text-foreground hover:underline transition-colors"
              >
                Billing
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
