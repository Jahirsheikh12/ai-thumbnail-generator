export type VariantScore = {
  readability: number;
  contrast: number;
  subjectFocus: number;
  hookStrength: number;
  overall: number;
};

export function scoreVariant(overlayText: string): VariantScore {
  const readability = Math.max(0.4, 1 - overlayText.length / 80);
  const contrast = 0.8;
  const subjectFocus = 0.75;
  const hookStrength = overlayText.match(/\b(WHY|HOW|TRUTH|MISTAKE|FIRST|NOW|DON'T)\b/i) ? 0.9 : 0.72;
  const overall = (readability + contrast + subjectFocus + hookStrength) / 4;

  return {
    readability: Number(readability.toFixed(2)),
    contrast,
    subjectFocus,
    hookStrength,
    overall: Number(overall.toFixed(2))
  };
}
