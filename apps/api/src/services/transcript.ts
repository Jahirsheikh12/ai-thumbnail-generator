export function parseSrtToPlainText(input: string) {
  return input
    .split(/\r?\n/)
    .filter((line) => !line.includes("-->") && !/^\d+$/.test(line.trim()))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeTranscript(input?: string) {
  if (!input) {
    return { text: "", source: "none" as const, confidence: 0.2 };
  }

  const maybeSrt = input.includes("-->") ? parseSrtToPlainText(input) : input;
  return {
    text: maybeSrt.trim(),
    source: "pasted" as const,
    confidence: maybeSrt.length > 300 ? 0.9 : 0.6
  };
}
