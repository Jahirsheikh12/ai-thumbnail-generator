import type { GenerationQuality, ThumbnailSize } from "@thumbnail/shared";
import sharp from "sharp";
import { env, isDemoRuntime } from "../config/env.js";

function escapeXml(input: string) {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getSizeDimensions(size: ThumbnailSize) {
  return size === "1280x720" ? { width: 1280, height: 720 } : { width: 1080, height: 1920 };
}

function hashPrompt(input: string) {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

async function generateDemoImage(prompt: string, size: ThumbnailSize, quality: GenerationQuality) {
  const { width, height } = getSizeDimensions(size);
  const seed = hashPrompt(`${prompt}:${quality}:${size}`);
  const accentA = `hsl(${seed % 360} 88% 60%)`;
  const accentB = `hsl(${(seed + 120) % 360} 78% 52%)`;
  const accentC = `hsl(${(seed + 220) % 360} 82% 48%)`;
  const words = prompt
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6)
    .join(" ")
    .toUpperCase();

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#09090b"/>
        <stop offset="45%" stop-color="${accentA}"/>
        <stop offset="100%" stop-color="${accentB}"/>
      </linearGradient>
      <radialGradient id="flare" cx="78%" cy="18%" r="65%">
        <stop offset="0%" stop-color="rgba(255,255,255,0.55)"/>
        <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
      </radialGradient>
      <filter id="shadow" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="12" stdDeviation="18" flood-color="rgba(0,0,0,0.45)"/>
      </filter>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <circle cx="${Math.round(width * 0.8)}" cy="${Math.round(height * 0.18)}" r="${Math.round(width * 0.18)}" fill="url(#flare)"/>
    <rect x="${Math.round(width * 0.06)}" y="${Math.round(height * 0.08)}" width="${Math.round(width * 0.4)}" height="${Math.round(height * 0.7)}" rx="32" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.35)" stroke-width="4"/>
    <rect x="${Math.round(width * 0.12)}" y="${Math.round(height * 0.16)}" width="${Math.round(width * 0.22)}" height="${Math.round(height * 0.28)}" rx="24" fill="${accentC}" opacity="0.9"/>
    <rect x="${Math.round(width * 0.5)}" y="${Math.round(height * 0.11)}" width="${Math.round(width * 0.38)}" height="${Math.round(height * 0.16)}" rx="24" fill="rgba(9,9,11,0.68)" stroke="rgba(255,255,255,0.22)" stroke-width="3"/>
    <text x="${Math.round(width * 0.54)}" y="${Math.round(height * 0.18)}" font-family="Arial Black, Impact, sans-serif" font-size="${Math.round(width * 0.043)}" font-weight="900" fill="#ffffff">${escapeXml(words || "STUDIO PREVIEW")}</text>
    <text x="${Math.round(width * 0.54)}" y="${Math.round(height * 0.24)}" font-family="Arial, sans-serif" font-size="${Math.round(width * 0.018)}" letter-spacing="1.2" fill="rgba(255,255,255,0.82)">Local ${quality.toUpperCase()} render</text>
    <g filter="url(#shadow)">
      <rect x="${Math.round(width * 0.48)}" y="${Math.round(height * 0.34)}" width="${Math.round(width * 0.38)}" height="${Math.round(height * 0.42)}" rx="28" fill="rgba(9,9,11,0.72)" stroke="rgba(255,255,255,0.24)" stroke-width="3"/>
      <text x="${Math.round(width * 0.54)}" y="${Math.round(height * 0.47)}" font-family="Arial Black, Impact, sans-serif" font-size="${Math.round(width * 0.056)}" font-weight="900" fill="#ffffff">CLICK</text>
      <text x="${Math.round(width * 0.54)}" y="${Math.round(height * 0.58)}" font-family="Arial Black, Impact, sans-serif" font-size="${Math.round(width * 0.056)}" font-weight="900" fill="#ffffff">FASTER</text>
      <text x="${Math.round(width * 0.54)}" y="${Math.round(height * 0.69)}" font-family="Arial, sans-serif" font-size="${Math.round(width * 0.02)}" fill="rgba(255,255,255,0.78)">Prompt-driven demo output</text>
    </g>
  </svg>
  `.trim();

  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function generateImage(prompt: string, size: ThumbnailSize, quality: GenerationQuality) {
  if (isDemoRuntime() || !env.NANO_BANANA_API_KEY || !env.NANO_BANANA_API_URL) {
    return generateDemoImage(prompt, size, quality);
  }

  const response = await fetch(env.NANO_BANANA_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.NANO_BANANA_API_KEY}`
    },
    body: JSON.stringify({
      action: "generate",
      prompt,
      size,
      quality
    })
  });

  if (!response.ok) {
    throw new Error(`Nano Banana generate failed: ${response.status}`);
  }

  const data = (await response.json()) as { imageBase64?: string; imageUrl?: string };

  if (data.imageBase64) {
    return Buffer.from(data.imageBase64, "base64");
  }

  if (data.imageUrl) {
    const imageResponse = await fetch(data.imageUrl);
    if (!imageResponse.ok) {
      throw new Error("Could not fetch image from Nano Banana URL");
    }

    const bytes = await imageResponse.arrayBuffer();
    return Buffer.from(bytes);
  }

  throw new Error("Nano Banana response missing image payload");
}
