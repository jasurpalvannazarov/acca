import { describe, expect, it, vi } from "vitest";
import { createAuthStorage } from "@/lib/auth-storage";
import { createDownRedis, createFakeRedis } from "../helpers";

describe("createAuthStorage", () => {
  it("stores values under the acca:auth: prefix with a TTL", async () => {
    const redis = createFakeRedis();
    const storage = createAuthStorage(redis);
    await storage.set("session-1", "payload", 60);
    expect(redis.store.get("acca:auth:session-1")).toEqual({ value: "payload", ttl: 60 });
    expect(await storage.get("session-1")).toBe("payload");
    await storage.delete("session-1");
    expect(await storage.get("session-1")).toBeNull();
  });

  it("increments a rate-limit counter and keeps its first TTL", async () => {
    const storage = createAuthStorage(createFakeRedis());
    expect(await storage.increment("rl:1.2.3.4", 10)).toBe(1);
    expect(await storage.increment("rl:1.2.3.4", 99)).toBe(2);
  });

  it("returns a value once from getAndDelete", async () => {
    const storage = createAuthStorage(createFakeRedis());
    await storage.set("token", "v");
    expect(await storage.getAndDelete("token")).toBe("v");
    expect(await storage.getAndDelete("token")).toBeNull();
  });

  it("falls back instead of throwing when Redis is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const storage = createAuthStorage(createDownRedis());
    await expect(storage.get("session-1")).resolves.toBeNull();
    await expect(storage.getAndDelete("session-1")).resolves.toBeNull();
    await expect(storage.increment("rl", 10)).resolves.toBe(0);
    await expect(storage.set("k", "v", 5)).resolves.toBeUndefined();
    await expect(storage.delete("k")).resolves.toBeUndefined();
  });
});
