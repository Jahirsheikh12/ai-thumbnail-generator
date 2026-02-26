"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import type { BrandKit } from "@thumbnail/shared";
import { fetchBrandKit, updateBrandKit } from "@/lib/api";
import { clearApiAuthToken, createApiAuth } from "@/lib/api-auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Save, User, Palette, Layout } from "lucide-react";

export function SettingsClient() {
  const { data: session } = useSession();
  const auth = useMemo(() => createApiAuth(), []);
  const [brandKit, setBrandKit] = useState<BrandKit | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      if (!session) {
        clearApiAuthToken();
        setBrandKit(null);
        return;
      }
      try {
        setLoading(true);
        const kit = await fetchBrandKit(auth);
        setBrandKit(kit);
      } catch (err) {
        console.error("Failed to fetch brand kit", err);
        setError("Failed to load settings. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    void init();
  }, [auth, session]);

  const handleSave = async () => {
    if (!brandKit) return;

    try {
      setSaving(true);
      setError(null);
      await updateBrandKit(auth, brandKit);
      setSaving(false);
    } catch (err) {
      console.error("Failed to save settings", err);
      setError("Failed to save changes.");
      setSaving(false);
    }
  };

  if (!session) {
    return (
      <div className="flex items-center justify-center p-10">
        <p className="text-muted-foreground">
          Please sign in to view settings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-20 pt-6">
      <div className="flex items-center justify-between glass-panel p-6 sm:p-8 rounded-2xl border-white/10 mb-8 relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <div className="relative z-10">
          <h1 className="text-3xl sm:text-4xl font-display font-bold uppercase tracking-widest text-white neon-text-glow">
            Settings
          </h1>
          <p className="text-muted-foreground mt-2 font-medium">
            Manage your account and global design preferences.
          </p>
        </div>
        <Button
          size="lg"
          onClick={() => void handleSave()}
          disabled={saving || loading || !brandKit}
          className="gap-3 group relative z-10"
        >
          {saving ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Save className="w-5 h-5 group-hover:scale-110 transition-transform" />
          )}
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium">
          {error}
        </div>
      )}

      {/* Profile Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Profile
          </CardTitle>
          <CardDescription>Your personal account details.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-2xl bg-black flex items-center justify-center overflow-hidden border border-white/10 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
              {session.user?.image ? (
                <img
                  src={session.user.image}
                  alt={session.user.name || "User"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-10 h-10 text-white/50" />
              )}
            </div>
            <div>
              <h3 className="font-display font-bold tracking-wider text-2xl text-white">
                {session.user?.name}
              </h3>
              <p className="text-sm font-medium text-primary uppercase tracking-widest mt-1">
                {session.user?.email}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Brand Kit Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-primary" />
            Brand Kit
          </CardTitle>
          <CardDescription>
            Set default styles for all your new thumbnails.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : brandKit ? (
            <div className="space-y-8">
              {/* Typography */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2">
                  Typography Defaults
                </h4>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Default Text Size (px)
                    </label>
                    <Input
                      type="number"
                      min={20}
                      max={200}
                      value={brandKit.defaultTextSize}
                      onChange={(e) =>
                        setBrandKit((prev) =>
                          prev
                            ? {
                                ...prev,
                                defaultTextSize: Number(e.target.value),
                              }
                            : null,
                        )
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Default Text Color
                    </label>
                    <div className="flex gap-3 items-center">
                      <div className="relative group rounded-xl overflow-hidden glass-panel border border-white/10 p-1 w-14 h-12 flex-shrink-0 cursor-pointer hover:border-primary/50 transition-colors shadow-[0_0_10px_rgba(0,0,0,0.5)]">
                        <Input
                          type="color"
                          className="w-full h-full p-0 border-0 cursor-pointer rounded-lg overflow-hidden absolute inset-0 opacity-0 z-10"
                          value={brandKit.defaultTextColor}
                          onChange={(e) =>
                            setBrandKit((prev) =>
                              prev
                                ? { ...prev, defaultTextColor: e.target.value }
                                : null,
                            )
                          }
                        />
                        <div
                          className="w-full h-full rounded-lg shadow-inner pointer-events-none"
                          style={{ backgroundColor: brandKit.defaultTextColor }}
                        />
                      </div>
                      <Input
                        type="text"
                        value={brandKit.defaultTextColor}
                        onChange={(e) =>
                          setBrandKit((prev) =>
                            prev
                              ? { ...prev, defaultTextColor: e.target.value }
                              : null,
                          )
                        }
                        className="flex-1 font-mono uppercase tracking-widest bg-black/50"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 glass-panel p-4 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                  <div className="relative flex items-center justify-center">
                    <input
                      type="checkbox"
                      id="lockPalette"
                      checked={brandKit.lockToPalette}
                      onChange={(e) =>
                        setBrandKit((prev) =>
                          prev
                            ? { ...prev, lockToPalette: e.target.checked }
                            : null,
                        )
                      }
                      className="peer appearance-none w-6 h-6 border-2 border-white/20 rounded bg-black/50 checked:bg-primary checked:border-primary transition-all cursor-pointer focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
                    />
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-0 peer-checked:opacity-100 transition-opacity">
                      <svg
                        className="w-4 h-4 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                  </div>
                  <label
                    htmlFor="lockPalette"
                    className="text-sm font-medium cursor-pointer text-white select-none"
                  >
                    Lock text colors to specific brand palette
                  </label>
                </div>
              </div>

              {/* Safe Area */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-border/50 pb-2">
                  <Layout className="w-4 h-4 text-muted-foreground" />
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Logo Safe Area
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground">
                  Define a region (x, y, width, height) where crucial elements
                  or logos should not be obscured.
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">
                      X Offset
                    </label>
                    <Input
                      type="number"
                      value={brandKit.safeArea.x}
                      onChange={(e) =>
                        setBrandKit((prev) =>
                          prev
                            ? {
                                ...prev,
                                safeArea: {
                                  ...prev.safeArea,
                                  x: Number(e.target.value),
                                },
                              }
                            : null,
                        )
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">
                      Y Offset
                    </label>
                    <Input
                      type="number"
                      value={brandKit.safeArea.y}
                      onChange={(e) =>
                        setBrandKit((prev) =>
                          prev
                            ? {
                                ...prev,
                                safeArea: {
                                  ...prev.safeArea,
                                  y: Number(e.target.value),
                                },
                              }
                            : null,
                        )
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">
                      Width
                    </label>
                    <Input
                      type="number"
                      value={brandKit.safeArea.width}
                      onChange={(e) =>
                        setBrandKit((prev) =>
                          prev
                            ? {
                                ...prev,
                                safeArea: {
                                  ...prev.safeArea,
                                  width: Number(e.target.value),
                                },
                              }
                            : null,
                        )
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">
                      Height
                    </label>
                    <Input
                      type="number"
                      value={brandKit.safeArea.height}
                      onChange={(e) =>
                        setBrandKit((prev) =>
                          prev
                            ? {
                                ...prev,
                                safeArea: {
                                  ...prev.safeArea,
                                  height: Number(e.target.value),
                                },
                              }
                            : null,
                        )
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-10">
              <p className="text-muted-foreground">
                Could not load Brand Kit configuration.
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
