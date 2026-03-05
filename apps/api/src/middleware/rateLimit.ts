import type { NextFunction, Request, Response } from "express";
import Redis from "ioredis";
import { RateLimiterMemory, RateLimiterRedis } from "rate-limiter-flexible";
import { env, isDemoRuntime } from "../config/env.js";
import { logger } from "../config/logger.js";

type LimiterResult = {
  msBeforeNext: number;
};

function isLimiterResult(value: unknown): value is LimiterResult {
  return Boolean(
    value &&
      typeof value === "object" &&
      "msBeforeNext" in value &&
      typeof (value as Record<string, unknown>).msBeforeNext === "number"
  );
}

const shouldUseRedis = Boolean(process.env.REDIS_URL) || !isDemoRuntime();
const redisClient = shouldUseRedis
  ? new Redis(env.REDIS_URL, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1
    })
  : null;

redisClient?.on("error", (error) => {
  logger.warn({ error }, "rate limiter redis unavailable");
});

async function consumeWithFallback(
  redisLimiter: RateLimiterRedis | null,
  memoryLimiter: RateLimiterMemory,
  key: string
) {
  if (!redisLimiter) {
    await memoryLimiter.consume(key);
    return;
  }

  try {
    await redisLimiter.consume(key);
    return;
  } catch (error) {
    if (isLimiterResult(error)) {
      throw error;
    }

    logger.warn({ error, key }, "rate limiter falling back to memory limiter");
    await memoryLimiter.consume(key);
  }
}

function toRetryAfterSeconds(msBeforeNext: number) {
  return Math.max(1, Math.ceil(msBeforeNext / 1000));
}

function sendLimitResponse(res: Response, message: string, limited: LimiterResult) {
  const retryAfterSec = toRetryAfterSeconds(limited.msBeforeNext);
  res.setHeader("Retry-After", String(retryAfterSec));
  return res.status(429).json({
    error: message,
    retryAfterSec
  });
}

function createLimiterBundle(keyPrefix: string, points: number, durationSec: number, blockDurationSec = 0) {
  return {
    redis: redisClient
      ? new RateLimiterRedis({
          storeClient: redisClient,
          keyPrefix,
          points,
          duration: durationSec,
          blockDuration: blockDurationSec
        })
      : null,
    memory: new RateLimiterMemory({
      keyPrefix: `${keyPrefix}:mem`,
      points,
      duration: durationSec,
      blockDuration: blockDurationSec
    })
  };
}

const publicLimiter = createLimiterBundle("api_public_ip", 30, 60, 30);
const globalIpLimiter = createLimiterBundle("api_global_ip", 240, 60, 20);
const authedUserLimiter = createLimiterBundle("api_authed_user", 360, 60, 20);
const expensiveUserLimiter = createLimiterBundle("api_expensive_user", 40, 300, 60);

export async function publicAuthExchangeRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || req.socket.remoteAddress || "unknown_ip";
  try {
    await consumeWithFallback(publicLimiter.redis, publicLimiter.memory, key);
    return next();
  } catch (error) {
    if (isLimiterResult(error)) {
      return sendLimitResponse(res, "Too many auth requests. Try again shortly.", error);
    }
    logger.error({ error }, "public auth rate limiter failed");
    return next();
  }
}

export async function apiGlobalRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || req.socket.remoteAddress || "unknown_ip";
  try {
    await consumeWithFallback(globalIpLimiter.redis, globalIpLimiter.memory, key);
    return next();
  } catch (error) {
    if (isLimiterResult(error)) {
      return sendLimitResponse(res, "Too many requests. Slow down and retry.", error);
    }
    logger.error({ error }, "global rate limiter failed");
    return next();
  }
}

export async function apiAuthedRateLimit(req: Request, res: Response, next: NextFunction) {
  const userKey = req.auth?.sub ?? req.ip ?? "unknown_actor";
  try {
    await consumeWithFallback(authedUserLimiter.redis, authedUserLimiter.memory, userKey);
    return next();
  } catch (error) {
    if (isLimiterResult(error)) {
      return sendLimitResponse(res, "Rate limit exceeded for this account.", error);
    }
    logger.error({ error }, "authed rate limiter failed");
    return next();
  }
}

export async function expensiveOperationRateLimit(req: Request, res: Response, next: NextFunction) {
  const userKey = req.auth?.sub ?? req.ip ?? "unknown_actor";
  const routePath = typeof req.route?.path === "string" ? req.route.path : req.path;
  const key = `${userKey}:${req.method}:${routePath}`;
  try {
    await consumeWithFallback(expensiveUserLimiter.redis, expensiveUserLimiter.memory, key);
    return next();
  } catch (error) {
    if (isLimiterResult(error)) {
      return sendLimitResponse(res, "Too many expensive operations. Please wait before retrying.", error);
    }
    logger.error({ error }, "expensive operation rate limiter failed");
    return next();
  }
}
