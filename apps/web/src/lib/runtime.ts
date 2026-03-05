const DEMO_NEXTAUTH_SECRET = "demo-nextauth-secret-for-local-studio";
const DEMO_NEXTAUTH_JWT_SECRET = "demo-nextauth-jwt-secret";

function isProduction() {
  return process.env.NODE_ENV === "production";
}

export function isDemoAuthEnabled() {
  return (
    process.env.APP_RUNTIME_MODE === "demo" ||
    (!isProduction() && (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET))
  );
}

export function hasGoogleAuth() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function getNextAuthSecret() {
  return process.env.NEXTAUTH_SECRET ?? (isDemoAuthEnabled() ? DEMO_NEXTAUTH_SECRET : undefined);
}

export function getNextAuthJwtSecret() {
  return process.env.NEXTAUTH_JWT_SECRET ?? (isDemoAuthEnabled() ? DEMO_NEXTAUTH_JWT_SECRET : undefined);
}
