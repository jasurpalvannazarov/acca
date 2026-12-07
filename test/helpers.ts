import type { RedisLike } from "@/lib/auth-storage";

/** In-memory Redis fake with the commands the auth storage uses. */
export function createFakeRedis(): RedisLike & { store: Map<string, { value: string; ttl?: number }> } {
  const store = new Map<string, { value: string; ttl?: number }>();
  return {
    store,
    async get(key: string) {
      return store.get(key)?.value ?? null;
    },
    async set(key: string, value: string, _mode?: "EX", seconds?: number) {
      store.set(key, { value, ttl: seconds });
      return "OK";
    },
    async getdel(key: string) {
      const entry = store.get(key);
      store.delete(key);
      return entry?.value ?? null;
    },
    async del(key: string) {
      return store.delete(key) ? 1 : 0;
    },
    async eval(_script: string, _numKeys: number, key: string, ttl: number) {
      const next = Number(store.get(key)?.value ?? 0) + 1;
      store.set(key, { value: String(next), ttl: store.get(key)?.ttl ?? ttl });
      return next;
    },
  };
}

/** A Redis client that is down: every command rejects. */
export function createDownRedis(): RedisLike {
  const down = async (): Promise<never> => {
    throw new Error("Connection is closed.");
  };
  return { get: down, set: down, getdel: down, del: down, eval: down };
}
