import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.js";

const apiJwtSecret = new TextEncoder().encode(env.API_JWT_SECRET);
const nextAuthSecret = new TextEncoder().encode(env.NEXTAUTH_JWT_SECRET);

export async function verifyNextAuthJwt(token: string) {
  const { payload } = await jwtVerify(token, nextAuthSecret);
  if (!payload.sub) {
    throw new Error("Missing subject in NextAuth token");
  }
  return payload;
}

export async function signApiJwt(payload: { sub: string; email?: string }) {
  const expiresInSec = 60 * 60 * 24 * 7;
  const token = await new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${expiresInSec}s`)
    .sign(apiJwtSecret);

  return {
    token,
    expiresAt: Date.now() + expiresInSec * 1000
  };
}

export async function verifyApiJwt(token: string) {
  const { payload } = await jwtVerify(token, apiJwtSecret);
  if (!payload.sub) {
    throw new Error("Invalid API token");
  }
  return payload;
}
