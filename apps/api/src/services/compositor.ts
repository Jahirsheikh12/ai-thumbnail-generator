import sharp from "sharp";

type RawEdits = {
  text?: string;
  textColor?: string;
  textSize?: number;
  x?: number;
  y?: number;
  stroke?: boolean;
  shadow?: boolean;
};

type SafeArea = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type BrandKit = {
  allowedColors: string[];
  defaultTextColor: string;
  defaultTextSize: number;
  safeArea: SafeArea;
  lockToPalette: boolean;
};

type AppliedEdits = {
  text: string;
  textColor: string;
  textSize: number;
  x: number;
  y: number;
  stroke: boolean;
  shadow: boolean;
};

type ComposeInput = {
  baseImage: Buffer;
  edits: RawEdits;
  brandKit?: BrandKit | null;
  applyBrandKit?: boolean;
};

type ComposeOutput = {
  imageBuffer: Buffer;
  width: number;
  height: number;
  appliedEdits: AppliedEdits;
  warnings: string[];
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function escapeXml(input: string) {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function normalizeHexColor(input: string | undefined, fallback: string) {
  const value = (input ?? fallback).trim();
  if (/^#[0-9a-f]{6}$/i.test(value)) {
    return value.toLowerCase();
  }
  return fallback;
}

function intersects(a: { x: number; y: number; width: number; height: number }, b: SafeArea) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function wrapText(text: string, maxCharsPerLine: number) {
  const chunks: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const words = rawLine.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      chunks.push("");
      continue;
    }
    let current = words[0];
    for (let idx = 1; idx < words.length; idx += 1) {
      const candidate = `${current} ${words[idx]}`;
      if (candidate.length <= maxCharsPerLine) {
        current = candidate;
      } else {
        chunks.push(current);
        current = words[idx];
      }
    }
    chunks.push(current);
  }
  return chunks.filter((line, index, all) => line.length > 0 || index < all.length - 1);
}

export async function composeThumbnailDeterministic(input: ComposeInput): Promise<ComposeOutput> {
  const warnings: string[] = [];
  const metadata = await sharp(input.baseImage).metadata();
  const width = metadata.width ?? 1280;
  const height = metadata.height ?? 720;

  const defaultText = (input.edits.text ?? "YOUR TITLE").trim() || "YOUR TITLE";
  const kit = input.applyBrandKit ? input.brandKit ?? null : null;
  const palette = (kit?.allowedColors ?? []).map((color) => color.toLowerCase());
  const fallbackColor = kit?.defaultTextColor ?? "#ffffff";

  let textColor = normalizeHexColor(input.edits.textColor, fallbackColor);
  const rawTextSize = Math.round(input.edits.textSize ?? kit?.defaultTextSize ?? 72);
  const textSize = clamp(rawTextSize, 24, Math.max(36, Math.floor(height * 0.35)));
  const stroke = input.edits.stroke ?? true;
  const shadow = input.edits.shadow ?? true;

  if (kit?.lockToPalette && palette.length > 0 && !palette.includes(textColor)) {
    textColor = palette[0];
    warnings.push("Text color was adjusted to match your brand palette.");
  }

  const maxCharsPerLine = Math.max(8, Math.floor((width * 0.62) / (textSize * 0.58)));
  const wrapped = wrapText(defaultText.toUpperCase(), maxCharsPerLine).slice(0, 4);
  const lineHeight = Math.max(18, Math.round(textSize * 1.05));
  const longestLine = wrapped.reduce((max, line) => Math.max(max, line.length), 0);
  const estimatedTextWidth = Math.round(Math.max(80, longestLine * textSize * 0.58));
  const estimatedTextHeight = Math.round(Math.max(lineHeight, wrapped.length * lineHeight));

  let x = Math.round(input.edits.x ?? Math.round(width * 0.08));
  let y = Math.round(input.edits.y ?? Math.round(height * 0.12));
  x = clamp(x, 0, Math.max(0, width - estimatedTextWidth));
  y = clamp(y, 0, Math.max(0, height - estimatedTextHeight));

  if (kit?.safeArea && intersects({ x, y, width: estimatedTextWidth, height: estimatedTextHeight }, kit.safeArea)) {
    const belowSafeArea = kit.safeArea.y + kit.safeArea.height + 16;
    const aboveSafeArea = kit.safeArea.y - estimatedTextHeight - 16;
    if (belowSafeArea + estimatedTextHeight <= height) {
      y = belowSafeArea;
    } else if (aboveSafeArea >= 0) {
      y = aboveSafeArea;
    } else {
      x = clamp(kit.safeArea.x - estimatedTextWidth - 16, 0, Math.max(0, width - estimatedTextWidth));
    }
    warnings.push("Text position was adjusted to respect the brand safe area.");
  }

  const strokeWidth = stroke ? Math.max(1, Math.round(textSize * 0.04)) : 0;
  const filter = shadow ? ' filter="url(#shadow)"' : "";
  const tspans = wrapped
    .map((line, index) => {
      const dy = index === 0 ? 0 : lineHeight;
      return `<tspan x="${x}" dy="${dy}">${escapeXml(line)}</tspan>`;
    })
    .join("");

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <defs>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="2" dy="2" stdDeviation="2.8" flood-color="#000000" flood-opacity="0.7"/>
    </filter>
  </defs>
  <text
    x="${x}"
    y="${y + textSize}"
    fill="${textColor}"
    font-size="${textSize}"
    font-family="Impact, Arial Black, sans-serif"
    font-weight="900"
    letter-spacing="0.5"
    ${filter}
    style="paint-order:stroke;stroke:#000;stroke-width:${strokeWidth}"
  >${tspans}</text>
</svg>
`.trim();

  const imageBuffer = await sharp(input.baseImage)
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .png()
    .toBuffer();

  return {
    imageBuffer,
    width,
    height,
    appliedEdits: {
      text: defaultText,
      textColor,
      textSize,
      x,
      y,
      stroke,
      shadow
    },
    warnings
  };
}
