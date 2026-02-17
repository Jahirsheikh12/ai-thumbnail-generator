import { randomUUID } from "node:crypto";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env.js";

const client = new S3Client({
  region: "auto",
  endpoint: env.R2_ENDPOINT,
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY
  }
});

export function buildR2Key(prefix: string, extension = "png") {
  return `${prefix}/${randomUUID()}.${extension}`;
}

export async function uploadBuffer(key: string, body: Buffer, contentType: string) {
  await client.send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: contentType
    })
  );
  return key;
}

export async function getSignedReadUrl(key: string, expiresInSec = 3600) {
  if (env.R2_PUBLIC_BASE_URL) {
    return `${env.R2_PUBLIC_BASE_URL.replace(/\/$/, "")}/${key}`;
  }

  const command = new GetObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: key
  });
  return getSignedUrl(client, command, { expiresIn: expiresInSec });
}

export async function getSignedWriteUrl(key: string, contentType: string, expiresInSec = 600) {
  const command = new PutObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: key,
    ContentType: contentType
  });
  return getSignedUrl(client, command, { expiresIn: expiresInSec });
}

export async function getObjectText(key: string) {
  const response = await client.send(
    new GetObjectCommand({
      Bucket: env.R2_BUCKET_NAME,
      Key: key
    })
  );

  if (!response.Body) {
    throw new Error("R2 object body not found");
  }

  return response.Body.transformToString();
}
