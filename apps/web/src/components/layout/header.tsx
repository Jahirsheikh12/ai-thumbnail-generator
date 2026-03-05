"use client";

import { useState } from "react";
import {
  Bell,
  User,
  LogOut,
  Settings as SettingsIcon,
  ChevronDown,
  Menu,
  LifeBuoy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

type HeaderProps = {
  isSidebarOpen: boolean;
  onMenuToggle: () => void;
};

export function Header({ isSidebarOpen, onMenuToggle }: HeaderProps) {
  const { data: session } = useSession();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  return (
    <header className="fixed top-0 z-30 w-full border-b border-white/5 bg-background/50 backdrop-blur-2xl md:pl-64 h-20 transition-all duration-300">
      <div className="flex h-20 items-center justify-between px-8">
        <div className="md:hidden flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="-ml-3 text-white hover:bg-white/5"
            onClick={onMenuToggle}
            aria-label={isSidebarOpen ? "Close navigation" : "Open navigation"}
          >
            <Menu className="h-6 w-6" />
          </Button>
          <span className="font-display font-bold text-xl tracking-widest uppercase text-white">
            Thumb<span className="text-primary neon-text-glow">Sync</span>
          </span>
        </div>

        {/* Spacer for desktop layout balance */}
        <div className="hidden md:block" />

        <div className="flex items-center gap-4 md:gap-8">
          <Button
            variant="ghost"
            size="icon"
            className="relative text-muted-foreground hover:text-white hover:bg-white/5 rounded-2xl transition-all"
          >
            <Bell className="h-5 w-5" />
            <span className="sr-only">Notifications</span>
            <span className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full bg-primary border border-background animate-pulse shadow-[0_0_10px_rgba(180,100,255,0.8)]" />
          </Button>

          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-4 focus:outline-none group glass-panel pl-2 pr-4 py-1.5 rounded-full border border-white/5 hover:border-white/10 transition-all shadow-none hover:shadow-[0_0_15px_rgba(180,100,255,0.15)]"
            >
              <div className="relative">
                <div className="h-9 w-9 rounded-full bg-black flex items-center justify-center border border-white/10 overflow-hidden ring-2 ring-transparent group-hover:ring-primary/40 transition-all shadow-[0_0_10px_rgba(0,0,0,0.5)]">
                  {session?.user?.image ? (
                    <img
                      src={session.user.image}
                      alt="User"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-4 w-4 text-white" />
                  )}
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-cyan-400 border-2 border-background rounded-full shadow-[0_0_8px_rgba(0,229,255,0.8)]"></span>
              </div>

              <div className="hidden md:block text-left">
                <p className="text-sm font-bold tracking-wide leading-none text-white group-hover:text-primary transition-colors">
                  {session?.user?.name || "Neural Editor"}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 font-semibold">
                  {session?.user?.email ? "Pro Member" : "Free Plan"}
                </p>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-muted-foreground transition-transform duration-300 hidden md:block group-hover:text-primary",
                  isDropdownOpen && "rotate-180 text-primary",
                )}
              />
            </button>

            <AnimatePresence>
              {isDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsDropdownOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="absolute right-0 top-full mt-4 w-60 z-50 rounded-2xl border border-white/10 glass-panel shadow-[0_15px_40px_-10px_rgba(0,0,0,0.8)] p-2 backdrop-blur-3xl bg-black/60"
                  >
                    <div className="px-3 py-3 border-b border-white/5 mb-2 md:hidden">
                      <p className="font-bold text-sm text-white">
                        {session?.user?.name || "Neural Editor"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate uppercase tracking-widest mt-1">
                        {session?.user?.email}
                      </p>
                    </div>

                    <Link
                      href="/dashboard/settings"
                      className="flex items-center gap-3 w-full px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-white hover:bg-white/5 rounded-xl transition-all"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <SettingsIcon className="h-4 w-4" />
                      <span>Settings</span>
                    </Link>
                    <Link
                      href="/help"
                      className="flex items-center gap-3 w-full px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-white hover:bg-white/5 rounded-xl transition-all"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <LifeBuoy className="h-4 w-4" />
                      <span>Help Center</span>
                    </Link>

                    <div className="my-2 border-t border-white/5" />

                    <button
                      onClick={() => signOut()}
                      className="flex items-center gap-3 w-full px-3 py-2.5 text-sm font-bold text-destructive hover:bg-destructive/10 hover:text-red-400 rounded-xl transition-all group"
                    >
                      <LogOut className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                      <span>Disconnect Node</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
