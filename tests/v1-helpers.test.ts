import { beforeAll, describe, expect, it, vi } from "vitest";

type HelpersModule = typeof import("../apps/api/src/routes/v1-helpers.js");

let helpers: HelpersModule;

beforeAll(async () => {
  process.env.API_JWT_SECRET = "12345678901234567890123456789012";
  process.env.NEXTAUTH_JWT_SECRET = "1234567890123456";
  process.env.CONVEX_URL = "https://example.convex.cloud";
  process.env.YOUTUBE_API_KEY = "test-youtube-key";
  process.env.OPENROUTER_API_KEY = "test-openrouter-key";
  process.env.OPENROUTER_MODEL = "meta-llama/llama-3.3-70b-instruct:free";
  process.env.OPENROUTER_APP_NAME = "AI Thumbnail Generator Tests";
  process.env.NANO_BANANA_API_KEY = "test-nano-key";
  process.env.NANO_BANANA_API_URL = "https://api.example.com/generate";
  process.env.INNGEST_EVENT_KEY = "event-key-test";
  process.env.INNGEST_SIGNING_KEY = "signkey-test";
  process.env.REDIS_URL = "redis://localhost:6379";
  process.env.R2_ENDPOINT = "https://r2.example.com";
  process.env.R2_ACCESS_KEY_ID = "test-access";
  process.env.R2_SECRET_ACCESS_KEY = "test-secret";
  process.env.R2_BUCKET_NAME = "thumb-bucket";

  helpers = await import("../apps/api/src/routes/v1-helpers.js");
});

describe("v1 route helpers", () => {
  it("sorts records by createdAt descending", () => {
    const sorted = helpers.sortByCreatedAtDesc([
      { id: "a", createdAt: 10 },
      { id: "b", createdAt: 30 },
      { id: "c", createdAt: 20 }
    ]);

    expect(sorted.map((item) => item.id)).toEqual(["b", "c", "a"]);
  });

  it("hydrates assets with signed URLs", async () => {
    const result = await helpers.addSignedReadUrls(
      [{ r2Key: "x" }, { r2Key: "y" }],
      async (key) => `signed://${key}`,
      900
    );

    expect(result).toEqual([
      { r2Key: "x", signedUrl: "signed://x" },
      { r2Key: "y", signedUrl: "signed://y" }
    ]);
  });

  it("enqueues generation jobs as Inngest events with matching concept IDs", async () => {
    const sendEvent = vi.fn(async () => ({}));

    await helpers.enqueueGenerationJobs({
      jobIds: ["job-1", "job-2"],
      acceptedConceptIds: ["concept-1", "concept-2"],
      projectId: "project-1",
      userId: "user-1",
      quality: "medium",
      sendEvent
    });

    expect(sendEvent).toHaveBeenCalledTimes(2);
    expect(sendEvent).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        id: "job-1",
        name: "thumbnail/generation.requested",
        data: expect.objectContaining({
          jobId: "job-1",
          conceptId: "concept-1",
          projectId: "project-1",
          userId: "user-1"
        })
      })
    );
  });

  it("maps insufficient credits errors to HTTP 402", () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const res = { status } as unknown as {
      status: (code: number) => { json: (payload: Record<string, unknown>) => unknown };
    };

    helpers.respondWithMappedError(res, new Error("Insufficient credits"), "fallback");

    expect(status).toHaveBeenCalledWith(402);
    expect(json).toHaveBeenCalledWith({
      error: "Insufficient credits. Please wait for reset or reduce generation count."
    });
  });
});
