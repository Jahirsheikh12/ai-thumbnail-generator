import sharp from "sharp";

type SafeArea = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type SuggestInput = {
  baseImage: Buffer;
  text: string;
  textSize: number;
  preferredColor: string;
  palette?: string[];
  safeArea?: SafeArea;
};

type SuggestOutput = {
  x: number;
  y: number;
  recommendedTextColor: string;
  legibilityScore: number;
  warnings: string[];
};

type CandidatePlacement = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function normalizeHexColor(input: string | undefined, fallback: string) {
  const value = (input ?? fallback).trim();
  if (/^#[0-9a-f]{6}$/i.test(value)) {
    return value.toLowerCase();
  }
  return fallback.toLowerCase();
}

function parseHexToRgb(color: string) {
  const value = color.replace("#", "");
  const normalized = value.length === 6 ? value : "ffffff";
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16)
  };
}

function relativeLuminance(color: { r: number; g: number; b: number }) {
  const channel = (value: number) => {
    const sRGB = value / 255;
    return sRGB <= 0.03928 ? sRGB / 12.92 : ((sRGB + 0.055) / 1.055) ** 2.4;
  };

  const r = channel(color.r);
  const g = channel(color.g);
  const b = channel(color.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(l1: number, l2: number) {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function intersects(a: CandidatePlacement, b: SafeArea) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function buildCandidateGrid(width: number, height: number, boxWidth: number, boxHeight: number) {
  const xAnchors = [0.06, 0.33, 0.6];
  const yAnchors = [0.08, 0.35, 0.64];
  const result: CandidatePlacement[] = [];

  for (const yRatio of yAnchors) {
    for (const xRatio of xAnchors) {
      result.push({
        x: clamp(Math.round(width * xRatio), 0, Math.max(0, width - boxWidth)),
        y: clamp(Math.round(height * yRatio), 0, Math.max(0, height - boxHeight)),
        width: boxWidth,
        height: boxHeight
      });
    }
  }

  return result;
}

function sampleAverageLuminance(
  data: Buffer,
  imageWidth: number,
  imageHeight: number,
  placement: CandidatePlacement,
  channels: number
) {
  const startX = clamp(placement.x, 0, imageWidth - 1);
  const startY = clamp(placement.y, 0, imageHeight - 1);
  const endX = clamp(placement.x + placement.width, 1, imageWidth);
  const endY = clamp(placement.y + placement.height, 1, imageHeight);
  const stride = Math.max(2, Math.floor(Math.min(placement.width, placement.height) / 18));

  let total = 0;
  let count = 0;

  for (let y = startY; y < endY; y += stride) {
    for (let x = startX; x < endX; x += stride) {
      const index = (y * imageWidth + x) * channels;
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      total += relativeLuminance({ r, g, b });
      count += 1;
    }
  }

  if (count === 0) {
    return 0.5;
  }

  return total / count;
}

export async function suggestTextPlacement(input: SuggestInput): Promise<SuggestOutput> {
  const warnings: string[] = [];
  const { data, info } = await sharp(input.baseImage)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const width = info.width;
  const height = info.height;
  const text = (input.text.trim() || "YOUR TITLE").toUpperCase();
  const textSize = clamp(Math.round(input.textSize), 24, Math.max(36, Math.floor(height * 0.34)));
  const estimatedWidth = Math.round(Math.max(120, Math.min(width * 0.8, text.length * textSize * 0.56)));
  const estimatedHeight = Math.round(Math.max(textSize * 1.15, Math.min(height * 0.4, textSize * 2.5)));

  const palette = new Set<string>([
    normalizeHexColor(input.preferredColor, "#ffffff"),
    "#ffffff",
    "#121212",
    ...(input.palette ?? []).map((color) => normalizeHexColor(color, "#ffffff"))
  ]);

  const candidates = buildCandidateGrid(width, height, estimatedWidth, estimatedHeight).filter((candidate) => {
    return input.safeArea ? !intersects(candidate, input.safeArea) : true;
  });

  const usableCandidates = candidates.length > 0 ? candidates : buildCandidateGrid(width, height, estimatedWidth, estimatedHeight);
  let bestPlacement = usableCandidates[0];
  let bestColor = "#ffffff";
  let bestScore = -1;

  for (const placement of usableCandidates) {
    const areaLuminance = sampleAverageLuminance(data, width, height, placement, info.channels);
    for (const color of palette) {
      const colorLuminance = relativeLuminance(parseHexToRgb(color));
      const contrast = contrastRatio(areaLuminance, colorLuminance);
      const normalized = clamp((contrast - 1) / 8, 0, 1);
      if (normalized > bestScore) {
        bestScore = normalized;
        bestPlacement = placement;
        bestColor = color;
      }
    }
  }

  if (bestScore < 0.45) {
    warnings.push("Text may be hard to read. Increase size, add stroke/shadow, or simplify background.");
  }

  if (input.safeArea && intersects(bestPlacement, input.safeArea)) {
    warnings.push("Suggested placement overlaps safe area.");
  }

  return {
    x: bestPlacement.x,
    y: bestPlacement.y,
    recommendedTextColor: bestColor,
    legibilityScore: Number(bestScore.toFixed(2)),
    warnings
  };
}
