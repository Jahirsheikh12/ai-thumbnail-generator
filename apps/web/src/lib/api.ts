import { AnalyzeVideoResponseSchema, BrandKitSchema } from "@thumbnail/shared";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";
const LEGACY_API_TOKEN_STORAGE_KEY = "apiAccessToken.v1";
let volatileApiToken: ApiTokenState | null = null;

export type ApiTokenState = {
  accessToken: string;
  expiresAt: number;
};

export type ApiAuth = {
  getToken: () => Promise<ApiTokenState>;
  refreshToken: () => Promise<ApiTokenState>;
};

export function getStoredApiToken(): ApiTokenState | null {
  return volatileApiToken;
}

export function setStoredApiToken(token: ApiTokenState | null) {
  volatileApiToken = token;

  // One-time cleanup from legacy persistent token storage.
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LEGACY_API_TOKEN_STORAGE_KEY);
  }
}

function isTokenExpiringSoon(token: ApiTokenState, skewMs = 60_000) {
  return Date.now() >= token.expiresAt - skewMs;
}

export async function exchangeForApiToken(): Promise<ApiTokenState> {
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

  const payload = (await exchange.json()) as {
    apiAccessToken: string;
    expiresAt: number;
  };

  return {
    accessToken: payload.apiAccessToken,
    expiresAt: payload.expiresAt
  };
}

async function parseApiError(response: Response) {
  const text = await response.text();
  return `API request failed (${response.status}): ${text}`;
}

export async function apiFetch<T>(
  path: string,
  auth: ApiAuth,
  options?: {
    method?: string;
    body?: unknown;
    idempotencyKey?: string;
  }
) {
  const runRequest = async (accessToken: string) => {
    return fetch(`${API_BASE_URL}${path}`, {
      method: options?.method ?? "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        ...(options?.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {})
      },
      body: options?.body ? JSON.stringify(options.body) : undefined
    });
  };

  let token = await auth.getToken();
  if (isTokenExpiringSoon(token)) {
    token = await auth.refreshToken();
  }

  let response = await runRequest(token.accessToken);

  if (response.status === 401) {
    token = await auth.refreshToken();
    response = await runRequest(token.accessToken);
  }

  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function analyzeVideo(
  auth: ApiAuth,
  input: {
    youtubeUrl: string;
    format: "16:9" | "9:16";
    transcriptText?: string;
    transcriptFileKey?: string;
  }
) {
  const data = await apiFetch<unknown>("/v1/videos/analyze", auth, {
    method: "POST",
    body: input
  });

  return AnalyzeVideoResponseSchema.parse(data);
}

export async function fetchBrandKit(auth: ApiAuth) {
  const response = await apiFetch<{ brandKit: unknown }>("/v1/brand-kit", auth);
  return BrandKitSchema.parse(response.brandKit);
}

export async function updateBrandKit(
  auth: ApiAuth,
  brandKit: unknown
) {
  const parsed = BrandKitSchema.parse(brandKit);
  return apiFetch<{ brandKitId: string; brandKit: unknown }>("/v1/brand-kit", auth, {
    method: "PUT",
    body: parsed
  });
}
