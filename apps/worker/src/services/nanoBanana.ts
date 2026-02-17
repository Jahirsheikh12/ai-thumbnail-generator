import { env } from "../config/env.js";

export async function generateImage(prompt: string, size: "1280x720" | "1080x1920", quality: "medium" | "high") {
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
    const imgRes = await fetch(data.imageUrl);
    if (!imgRes.ok) {
      throw new Error("Could not fetch image from Nano Banana URL");
    }
    const bytes = await imgRes.arrayBuffer();
    return Buffer.from(bytes);
  }

  throw new Error("Nano Banana response missing image payload");
}
