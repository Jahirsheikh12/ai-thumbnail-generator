import { ConvexHttpClient } from "convex/browser";
import { isDemoRuntime, requireLiveEnv } from "../config/env.js";
import { runDemoMutation, runDemoQuery } from "./demoRuntime.js";

let client: ConvexHttpClient | null = null;

function getClient() {
  if (!client) {
    client = new ConvexHttpClient(requireLiveEnv("CONVEX_URL"));
  }

  return client;
}

export async function convexMutation<T = unknown>(name: string, args: Record<string, unknown>) {
  if (isDemoRuntime()) {
    return runDemoMutation<T>(name, args);
  }

  return getClient().mutation(name as never, args as never) as Promise<T>;
}

export async function convexQuery<T = unknown>(name: string, args: Record<string, unknown>) {
  if (isDemoRuntime()) {
    return runDemoQuery<T>(name, args);
  }

  return getClient().query(name as never, args as never) as Promise<T>;
}
