import { randomUUID } from "node:crypto";
import aws4 from "aws4";
import { env } from "../config/env.js";

const endpoint = new URL(env.R2_ENDPOINT);
const endpointPathPrefix = endpoint.pathname.replace(/\/$/, "");
const MAX_PRESIGN_EXPIRY_SEC = 60 * 60 * 24 * 7;

type PresignOptions = {
  method: "GET" | "PUT";
  key: string;
  expiresInSec: number;
  contentType?: string;
};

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

function presignR2Url(options: PresignOptions) {
  const expires = clampPresignExpiry(options.expiresInSec);
  const basePath = buildObjectPath(options.key);
  const pathWithExpiry = `${basePath}?X-Amz-Expires=${expires}`;

  const signed = aws4.sign(
    {
      host: endpoint.host,
      service: "s3",
      region: "auto",
      method: options.method,
      path: pathWithExpiry,
      signQuery: true,
      headers: options.contentType ? { "Content-Type": options.contentType } : undefined
    },
    {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY
    }
  );

  return `${endpoint.origin}${signed.path}`;
}

async function fetchOrThrow(url: string, init: RequestInit, operation: string) {
  const response = await fetch(url, init);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`${operation} failed (${response.status}): ${body.slice(0, 400)}`);
  }

  return response;
}

export function buildR2Key(prefix: string, extension = "png") {
  return `${prefix}/${randomUUID()}.${extension}`;
}

export async function uploadBuffer(key: string, body: Buffer, contentType: string) {
  const url = presignR2Url({
    method: "PUT",
    key,
    contentType,
    expiresInSec: 600
  });

  await fetchOrThrow(
    url,
    {
      method: "PUT",
      headers: {
        "Content-Type": contentType
      },
      body: new Uint8Array(body)
    },
    "R2 upload"
  );

  return key;
}

export async function getSignedReadUrl(key: string, expiresInSec = 3600) {
  if (env.R2_PUBLIC_BASE_URL) {
    const encodedKey = encodeR2Key(key);
    return `${env.R2_PUBLIC_BASE_URL.replace(/\/$/, "")}/${encodedKey}`;
  }

  return presignR2Url({
    method: "GET",
    key,
    expiresInSec
  });
}

export async function getSignedWriteUrl(key: string, contentType: string, expiresInSec = 600) {
  return presignR2Url({
    method: "PUT",
    key,
    contentType,
    expiresInSec
  });
}

export async function getObjectBuffer(key: string) {
  const url = presignR2Url({
    method: "GET",
    key,
    expiresInSec: 600
  });

  const response = await fetchOrThrow(url, { method: "GET" }, "R2 download");
  const bytes = await response.arrayBuffer();
  return Buffer.from(bytes);
}

export async function getObjectText(key: string) {
  const buffer = await getObjectBuffer(key);
  return buffer.toString("utf8");
}
