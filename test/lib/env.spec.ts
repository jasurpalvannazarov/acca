import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const valid = {
  DATABASE_URL: "postgresql://acca:acca@localhost:5432/acca",
  REDIS_URL: "redis://localhost:6379",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
};

describe("parseEnv", () => {
  it("accepts a complete environment", () => {
    expect(parseEnv(valid)).toEqual(valid);
  });

  it("names every missing or invalid variable", () => {
    expect(() => parseEnv({ ...valid, REDIS_URL: undefined, BETTER_AUTH_SECRET: "short" })).toThrow(
      /REDIS_URL, BETTER_AUTH_SECRET/,
    );
  });
});
