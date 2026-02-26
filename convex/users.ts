import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const DEFAULT_MONTHLY_CREDITS = 200;
const THIRTY_DAYS_MS = 1000 * 60 * 60 * 24 * 30;

async function getOrCreateUser(ctx: any, userId: string, email?: string | null) {
  const now = Date.now();
  const existing = await ctx.db
    .query("users")
    .withIndex("by_user_id", (q: any) => q.eq("userId", userId))
    .first();

  if (!existing) {
    const id = await ctx.db.insert("users", {
      userId,
      email: email ?? undefined,
      monthlyCredits: DEFAULT_MONTHLY_CREDITS,
      creditsResetAt: now + THIRTY_DAYS_MS,
      createdAt: now,
      updatedAt: now
    });
    return (await ctx.db.get(id))!;
  }

  if (existing.creditsResetAt <= now) {
    await ctx.db.patch(existing._id, {
      monthlyCredits: DEFAULT_MONTHLY_CREDITS,
      creditsResetAt: now + THIRTY_DAYS_MS,
      updatedAt: now
    });
    return (await ctx.db.get(existing._id))!;
  }

  if (email && existing.email !== email) {
    await ctx.db.patch(existing._id, { email, updatedAt: now });
    return (await ctx.db.get(existing._id))!;
  }

  return existing;
}

export const ensureUser = mutation({
  args: {
    userId: v.string(),
    email: v.optional(v.union(v.string(), v.null()))
  },
  handler: async (ctx, args) => {
    const user = await getOrCreateUser(ctx, args.userId, args.email ?? undefined);
    return {
      userId: user.userId,
      monthlyCredits: user.monthlyCredits,
      creditsResetAt: user.creditsResetAt
    };
  }
});

export const getUserCredits = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .first();
    return user?.monthlyCredits ?? 0;
  }
});

export const getBrandKit = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const kit = await ctx.db
      .query("brandKits")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (!kit) {
      return null;
    }

    return {
      _id: String(kit._id),
      name: kit.name,
      allowedColors: kit.allowedColors,
      defaultTextColor: kit.defaultTextColor,
      defaultTextSize: kit.defaultTextSize,
      safeArea: kit.safeArea,
      lockToPalette: kit.lockToPalette,
      updatedAt: kit.updatedAt
    };
  }
});

export const upsertBrandKit = mutation({
  args: {
    userId: v.string(),
    name: v.string(),
    allowedColors: v.array(v.string()),
    defaultTextColor: v.string(),
    defaultTextSize: v.number(),
    safeArea: v.object({
      x: v.number(),
      y: v.number(),
      width: v.number(),
      height: v.number()
    }),
    lockToPalette: v.boolean()
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("brandKits")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (!existing) {
      const createdId = await ctx.db.insert("brandKits", {
        userId: args.userId,
        name: args.name,
        allowedColors: args.allowedColors,
        defaultTextColor: args.defaultTextColor,
        defaultTextSize: args.defaultTextSize,
        safeArea: args.safeArea,
        lockToPalette: args.lockToPalette,
        createdAt: now,
        updatedAt: now
      });
      return { brandKitId: String(createdId) };
    }

    await ctx.db.patch(existing._id, {
      name: args.name,
      allowedColors: args.allowedColors,
      defaultTextColor: args.defaultTextColor,
      defaultTextSize: args.defaultTextSize,
      safeArea: args.safeArea,
      lockToPalette: args.lockToPalette,
      updatedAt: now
    });

    return { brandKitId: String(existing._id) };
  }
});
