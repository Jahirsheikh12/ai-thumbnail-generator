import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    userId: v.string(),
    email: v.optional(v.string()),
    monthlyCredits: v.number(),
    creditsResetAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_user_id", ["userId"]),

  projects: defineTable({
    userId: v.string(),
    youtubeUrl: v.string(),
    format: v.union(v.literal("16:9"), v.literal("9:16")),
    status: v.string(),
    selectedVariantId: v.optional(v.id("variants")),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_user", ["userId"]),

  videoContexts: defineTable({
    projectId: v.id("projects"),
    videoId: v.string(),
    title: v.string(),
    description: v.string(),
    tags: v.array(v.string()),
    channelName: v.string(),
    topComments: v.array(v.string()),
    transcriptSource: v.union(v.literal("none"), v.literal("upload"), v.literal("pasted")),
    transcriptConfidence: v.number(),
    createdAt: v.number()
  }).index("by_project", ["projectId"]),

  analysisBriefs: defineTable({
    projectId: v.id("projects"),
    topic: v.string(),
    audience: v.string(),
    hooks: v.array(v.string()),
    emotionalAngles: v.array(v.string()),
    styleDirection: v.string(),
    forbiddenTerms: v.array(v.string()),
    createdAt: v.number()
  }).index("by_project", ["projectId"]),

  conceptSpecs: defineTable({
    projectId: v.id("projects"),
    conceptId: v.string(),
    overlayText: v.string(),
    compositionNotes: v.string(),
    palette: v.string(),
    typographyHint: v.string(),
    negativePrompt: v.string(),
    createdAt: v.number()
  }).index("by_project", ["projectId"]).index("by_project_concept", ["projectId", "conceptId"]),

  jobs: defineTable({
    userId: v.string(),
    projectId: v.id("projects"),
    conceptId: v.string(),
    quality: v.union(v.literal("medium"), v.literal("high")),
    state: v.union(v.literal("queued"), v.literal("processing"), v.literal("completed"), v.literal("failed")),
    attempts: v.number(),
    errorCode: v.optional(v.string()),
    idempotencyKey: v.optional(v.string()),
    variantId: v.optional(v.id("variants")),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_user", ["userId"]).index("by_project", ["projectId"]),

  variants: defineTable({
    projectId: v.id("projects"),
    conceptId: v.string(),
    r2Key: v.string(),
    width: v.number(),
    height: v.number(),
    score: v.object({
      readability: v.number(),
      contrast: v.number(),
      subjectFocus: v.number(),
      hookStrength: v.number(),
      overall: v.number()
    }),
    promptSnapshot: v.string(),
    createdAt: v.number()
  }).index("by_project", ["projectId"]),

  finalAssets: defineTable({
    projectId: v.id("projects"),
    variantId: v.id("variants"),
    r2Key: v.string(),
    edits: v.object({
      text: v.optional(v.string()),
      textColor: v.optional(v.string()),
      textSize: v.optional(v.number()),
      x: v.optional(v.number()),
      y: v.optional(v.number()),
      shadow: v.optional(v.boolean()),
      stroke: v.optional(v.boolean())
    }),
    createdAt: v.number()
  }).index("by_project", ["projectId"]),

  creditLedger: defineTable({
    userId: v.string(),
    eventType: v.string(),
    delta: v.number(),
    projectId: v.optional(v.id("projects")),
    createdAt: v.number()
  }).index("by_user", ["userId"]),

  idempotencyKeys: defineTable({
    userId: v.string(),
    operation: v.string(),
    key: v.string(),
    payload: v.string(),
    createdAt: v.number()
  }).index("by_user_operation_key", ["userId", "operation", "key"])
});
