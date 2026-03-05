import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { SignJWT } from "jose";
import { getNextAuthJwtSecret, getNextAuthSecret } from "@/lib/runtime";

export async function GET(request: NextRequest) {
  const token = await getToken({ req: request, secret: getNextAuthSecret() });

  if (!token?.sub) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const secret = getNextAuthJwtSecret();
  if (!secret) {
    return NextResponse.json({ error: "Missing NEXTAUTH_JWT_SECRET" }, { status: 500 });
  }

  const signer = new TextEncoder().encode(secret);
  const signed = await new SignJWT({ email: token.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(token.sub)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(signer);

  return NextResponse.json({ nextAuthJwt: signed });
}
