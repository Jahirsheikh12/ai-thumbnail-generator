import { google } from "googleapis";
import { env, isDemoRuntime } from "../config/env.js";

export function extractVideoId(url: string) {
  const parsed = new URL(url);

  if (parsed.hostname.includes("youtu.be")) {
    return parsed.pathname.replace("/", "").trim();
  }

  const idFromQuery = parsed.searchParams.get("v");
  if (idFromQuery) {
    return idFromQuery;
  }

  const pathParts = parsed.pathname.split("/").filter(Boolean);
  const shortsIndex = pathParts.findIndex((p) => p === "shorts");
  if (shortsIndex >= 0 && pathParts[shortsIndex + 1]) {
    return pathParts[shortsIndex + 1];
  }

  throw new Error("Unable to extract YouTube video ID");
}

function getDemoVideoContext(youtubeUrl: string) {
  const videoId = extractVideoId(youtubeUrl);

  return {
    videoId,
    title: "How Top Creators Engineer Click-Worthy Thumbnails",
    description:
      "A local demo analysis context that simulates a creator breakdown video so the studio can run without YouTube API credentials.",
    tags: ["thumbnail design", "creator growth", "youtube strategy", "click-through rate"],
    channelName: "ThumbSync Lab",
    topComments: [
      "This is the kind of thumbnail breakdown I was looking for.",
      "The before and after examples are incredibly useful.",
      "Please make more creator growth deep-dives like this."
    ]
  };
}

export async function fetchVideoContext(youtubeUrl: string) {
  if (isDemoRuntime() || !env.YOUTUBE_API_KEY) {
    return getDemoVideoContext(youtubeUrl);
  }

  const videoId = extractVideoId(youtubeUrl);
  const youtube = google.youtube({
    version: "v3",
    auth: env.YOUTUBE_API_KEY
  });

  const [videoRes, commentsRes] = await Promise.all([
    youtube.videos.list({
      part: ["snippet", "statistics", "contentDetails"],
      id: [videoId],
      maxResults: 1
    }),
    youtube.commentThreads.list({
      part: ["snippet"],
      videoId,
      maxResults: 10,
      order: "relevance"
    })
  ]);

  const item = videoRes.data.items?.[0];
  if (!item || !item.snippet) {
    throw new Error("Video not found or inaccessible");
  }

  const topComments = (commentsRes.data.items ?? [])
    .map((entry) => entry.snippet?.topLevelComment?.snippet?.textDisplay)
    .filter((comment): comment is string => Boolean(comment));

  return {
    videoId,
    title: item.snippet.title ?? "",
    description: item.snippet.description ?? "",
    tags: item.snippet.tags ?? [],
    channelName: item.snippet.channelTitle ?? "",
    topComments
  };
}
