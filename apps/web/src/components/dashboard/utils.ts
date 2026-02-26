import type { Variant } from "@/components/dashboard/types";

export function normalizeHexColor(input: string, fallback = "#ffffff") {
  const value = input.trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(value) ? value : fallback;
}

export function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleString();
}

export function scoreTextHook(hook: string) {
  return /\b(why|how|truth|mistake|first|now|don't|secret|before)\b/i.test(hook) ? 0.9 : 0.7;
}

export function mergeVariants(existing: Variant[], incoming: Variant[]) {
  const byId = new Map<string, Variant>();

  for (const variant of existing) {
    byId.set(variant._id, variant);
  }

  for (const variant of incoming) {
    byId.set(variant._id, { ...byId.get(variant._id), ...variant });
  }

  return Array.from(byId.values());
}
