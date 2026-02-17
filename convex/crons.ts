import { cronJobs } from "convex/server";
import { internalMutation } from "./_generated/server";

const crons = cronJobs();

export const resetCreditsInternal = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const users = await ctx.db.query("users").collect();

    for (const user of users) {
      if (user.creditsResetAt <= now) {
        await ctx.db.patch(user._id, {
          monthlyCredits: 200,
          creditsResetAt: now + 1000 * 60 * 60 * 24 * 30,
          updatedAt: now
        });
      }
    }
  }
});

crons.interval("reset monthly credits", { hours: 24 }, "crons:resetCreditsInternal", {});

export default crons;
