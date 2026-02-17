import { AnalyzeVideoResponseSchema } from "@thumbnail/shared";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export async function exchangeForApiToken() {
  const tokenRes = await fetch("/api/auth/exchange-token", {
    method: "GET",
    credentials: "include"
  });

  if (!tokenRes.ok) {
    throw new Error("Could not create auth exchange token");
  }

  const { nextAuthJwt } = (await tokenRes.json()) as { nextAuthJwt: string };

  const exchange = await fetch(`${API_BASE_URL}/v1/auth/exchange`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nextAuthJwt })
  });

  if (!exchange.ok) {
    throw new Error("Auth exchange failed");
  }

  return (await exchange.json()) as {
    apiAccessToken: string;
    expiresAt: number;
  };
}

export async function apiFetch<T>(
  path: string,
  accessToken: string,
  options?: {
    method?: string;
    body?: unknown;
    idempotencyKey?: string;
  }
) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(options?.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {})
    },
    body: options?.body ? JSON.stringify(options.body) : undefined
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`API request failed (${response.status}): ${text}`);
  }

  return (await response.json()) as T;
}

export async function analyzeVideo(
  accessToken: string,
  input: {
    youtubeUrl: string;
    format: "16:9" | "9:16";
    transcriptText?: string;
    transcriptFileKey?: string;
  }
) {
  const data = await apiFetch<unknown>("/v1/videos/analyze", accessToken, {
    method: "POST",
    body: input
  });

  return AnalyzeVideoResponseSchema.parse(data);
}
