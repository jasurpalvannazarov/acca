import "server-only";
import Redis from "ioredis";
import { env } from "@/lib/env";

const globalForRedis = globalThis as unknown as { redis?: Redis };

function createClient(): Redis {
  return new Redis(env.REDIS_URL, {
    // Fail fast when Redis is down: Postgres stays the source of truth, so callers fall back instead of waiting.
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    connectTimeout: 1000,
    lazyConnect: false,
  });
}

export const redis: Redis = globalForRedis.redis ?? createClient();

redis.on("error", (error: Error) => {
  console.error("[lib/redis] connection error:", error.message);
});

if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
}
