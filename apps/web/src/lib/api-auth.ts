import { exchangeForApiToken, getStoredApiToken, setStoredApiToken, type ApiAuth, type ApiTokenState } from "@/lib/api";

const TOKEN_EXPIRY_SKEW_MS = 60_000;

function isTokenFresh(token: ApiTokenState, skewMs = TOKEN_EXPIRY_SKEW_MS) {
  return Date.now() < token.expiresAt - skewMs;
}

async function refreshToken() {
  const refreshed = await exchangeForApiToken();
  setStoredApiToken(refreshed);
  return refreshed;
}

export function clearApiAuthToken() {
  setStoredApiToken(null);
}

export function createApiAuth(): ApiAuth {
  return {
    async getToken() {
      const token = getStoredApiToken();
      if (token && isTokenFresh(token)) {
        return token;
      }
      return refreshToken();
    },
    refreshToken
  };
}
