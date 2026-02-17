import { ConvexHttpClient } from "convex/browser";
import { env } from "../config/env.js";

const client = new ConvexHttpClient(env.CONVEX_URL);

export async function convexMutation<T = unknown>(name: string, args: Record<string, unknown>) {
  return client.mutation(name as never, args as never) as Promise<T>;
}

export async function convexQuery<T = unknown>(name: string, args: Record<string, unknown>) {
  return client.query(name as never, args as never) as Promise<T>;
}
