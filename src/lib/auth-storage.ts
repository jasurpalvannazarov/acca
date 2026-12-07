import type { SecondaryStorage } from "better-auth";

/** The few Redis commands the auth storage needs; lets tests pass a fake. */
export type RedisLike = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, mode: "EX", seconds: number): Promise<unknown>;
  set(key: string, value: string): Promise<unknown>;
  getdel(key: string): Promise<string | null>;
  del(key: string): Promise<number>;
  eval(script: string, numKeys: number, key: string, ttl: number): Promise<unknown>;
};

const PREFIX = "acca:auth:";

// INCR plus EXPIRE only on creation, in one atomic step (Better Auth's rate-limit contract).
const INCREMENT_SCRIPT =
  "local v = redis.call('INCR', KEYS[1]) if v == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end return v";

function logFailure(operation: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[lib/auth-storage] ${operation} failed, falling back:`, message);
}

/**
 * Better Auth secondary storage on Redis. Every call swallows Redis failures: sessions are also stored in
 * Postgres, so a miss falls back to the database, and rate limiting is skipped rather than blocking sign-in.
 */
export function createAuthStorage(redis: RedisLike): SecondaryStorage {
  return {
    async get(key) {
      try {
        return await redis.get(PREFIX + key);
      } catch (error) {
        logFailure("get", error);
        return null;
      }
    },
    async getAndDelete(key) {
      try {
        return await redis.getdel(PREFIX + key);
      } catch (error) {
        logFailure("getAndDelete", error);
        return null;
      }
    },
    async increment(key, ttl) {
      try {
        return Number(await redis.eval(INCREMENT_SCRIPT, 1, PREFIX + key, ttl));
      } catch (error) {
        logFailure("increment", error);
        return 0;
      }
    },
    async set(key, value, ttl) {
      try {
        if (ttl) await redis.set(PREFIX + key, value, "EX", ttl);
        else await redis.set(PREFIX + key, value);
      } catch (error) {
        logFailure("set", error);
      }
    },
    async delete(key) {
      try {
        await redis.del(PREFIX + key);
      } catch (error) {
        logFailure("delete", error);
      }
    },
  };
}
