import { randomUUID } from "node:crypto";
import aws4 from "aws4";
import { env } from "../config/env.js";

const endpoint = new URL(env.R2_ENDPOINT);
const endpointPathPrefix = endpoint.pathname.replace(/\/$/, "");
const MAX_PRESIGN_EXPIRY_SEC = 60 * 60 * 24 * 7;

function encodeR2Key(key: string) {
  return key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function buildObjectPath(key: string) {
  const encodedKey = encodeR2Key(key);
  const rawPath = `${endpointPathPrefix}/${env.R2_BUCKET_NAME}/${encodedKey}`;
  const normalized = rawPath.replace(/\/+/g, "/");
  return normalized.startsWith("/") ? normalized : `/${normalized}`;
}

function clampPresignExpiry(expiresInSec: number) {
  return Math.max(1, Math.min(Math.floor(expiresInSec), MAX_PRESIGN_EXPIRY_SEC));
}

function presignPutUrl(key: string, contentType: string, expiresInSec = 900) {
  const expires = clampPresignExpiry(expiresInSec);
  const basePath = buildObjectPath(key);
  const pathWithExpiry = `${basePath}?X-Amz-Expires=${expires}`;

  const signed = aws4.sign(
    {
      host: endpoint.host,
      service: "s3",
      region: "auto",
      method: "PUT",
      path: pathWithExpiry,
      signQuery: true,
      headers: { "Content-Type": contentType }
    },
    {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY
    }
  );

  return `${endpoint.origin}${signed.path}`;
}

export async function uploadVariant(content: Buffer, projectId: string) {
  const key = `variants/${projectId}/${randomUUID()}.png`;
  const signedPutUrl = presignPutUrl(key, "image/png", 900);

  const response = await fetch(signedPutUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "image/png"
    },
    body: new Uint8Array(content)
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`R2 variant upload failed (${response.status}): ${detail.slice(0, 400)}`);
  }

  return key;
}
