"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Settings,
  Sparkles,
  Image as ImageIcon,
  Zap,
  CreditCard,
  LifeBuoy,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export function Sidebar() {
  const pathname = usePathname();

  const links = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/projects", label: "Projects", icon: ImageIcon },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ];

  const secondaryLinks = [
    { href: "/help", label: "Help & Support", icon: LifeBuoy },
    { href: "/billing", label: "Billing", icon: CreditCard },
  ];

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 -translate-x-full border-r border-white/5 bg-background/50 backdrop-blur-2xl transition-transform md:translate-x-0 flex flex-col">
      <div className="flex-1 px-4 py-6 flex flex-col">
        <Link href="/" className="mb-8 flex items-center pl-2 group">
          <div className="w-8 h-8 rounded-xl bg-background border border-white/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform shadow-[0_0_15px_rgba(180,100,255,0.3)] mr-3 relative overflow-hidden">
            <div className="absolute inset-0 bg-primary/20 group-hover:bg-primary/40 transition-colors" />
            <Sparkles size={16} className="relative z-10 neon-text-glow" />
          </div>
          <span className="self-center whitespace-nowrap text-xl font-bold font-display uppercase tracking-widest text-white">
            Thumb<span className="text-primary neon-text-glow">Sync</span>
          </span>
        </Link>

        <div className="space-y-1.5 mb-8">
          <p className="px-2 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] mb-3">
            Menu
          </p>
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center rounded-xl px-3 py-3 text-sm font-medium transition-all duration-300 group relative overflow-hidden",
                  isActive
                    ? "text-white bg-primary/10 border-white/10 shadow-[inset_0_0_20px_rgba(180,100,255,0.1)]"
                    : "text-muted-foreground hover:bg-white/[0.04] hover:text-white border border-transparent hover:border-white/5",
                )}
              >
                {isActive && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary neon-border-glow shadow-[0_0_15px_#B464FF]" />
                )}
                <Icon
                  className={cn(
                    "mr-3 h-5 w-5 transition-transform duration-300",
                    isActive
                      ? "text-primary scale-110"
                      : "text-muted-foreground group-hover:text-white",
                  )}
                />
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <p className="px-2 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] mb-3">
            Support
          </p>
          {secondaryLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center rounded-xl px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-white/[0.04] hover:text-white transition-all duration-300 border border-transparent hover:border-white/5 group"
              >
                <Icon className="mr-3 h-5 w-5 text-muted-foreground group-hover:text-white transition-colors" />
                {link.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Usage Stats & Upgrade */}
      <div className="p-4 border-t border-white/5 bg-black/20">
        <div className="rounded-2xl glass-panel p-4 relative overflow-hidden group border-white/10">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/20 rounded-full blur-2xl group-hover:bg-primary/30 transition-colors" />
          <div className="absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-40 transition-opacity">
            <Zap className="w-10 h-10 text-cyan-400" />
          </div>

          <h4 className="font-bold text-white relative z-10 flex items-center gap-2 tracking-wide font-display">
            FREE PLAN
            <span className="text-[9px] font-body tracking-wider bg-primary/30 text-primary border border-primary/50 px-1.5 py-0.5 rounded shadow-[0_0_10px_rgba(180,100,255,0.3)]">
              BASIC
            </span>
          </h4>

          <div className="mt-4 mb-3 relative z-10">
            <div className="flex justify-between text-xs mb-2 font-medium">
              <span className="text-muted-foreground">Generations</span>
              <span className="text-white">
                5 / <span className="text-muted-foreground">10</span>
              </span>
            </div>
            <div className="h-1.5 w-full bg-black/50 rounded-full overflow-hidden border border-white/5">
              <div className="h-full bg-gradient-to-r from-cyan-400 to-primary w-[50%] shadow-[0_0_10px_#B464FF]" />
            </div>
          </div>

          <Button
            size="sm"
            className="w-full relative z-10 bg-white text-black hover:bg-gray-200 border-none font-bold text-xs rounded-xl transition-transform hover:scale-[1.02] active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
          >
            <Zap className="w-3.5 h-3.5 mr-1.5 fill-black" /> Upgrade to Pro
          </Button>
        </div>
      </div>
    </aside>
  );
}
