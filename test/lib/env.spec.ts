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

  it("defaults BETTER_AUTH_URL to the production domain on Vercel", () => {
    const env = parseEnv({
      ...valid,
      BETTER_AUTH_URL: undefined,
      VERCEL_ENV: "production",
      VERCEL_PROJECT_PRODUCTION_URL: "acca.example.app",
      VERCEL_URL: "acca-123.example.app",
    });
    expect(env.BETTER_AUTH_URL).toBe("https://acca.example.app");
  });

  it("defaults BETTER_AUTH_URL to the branch domain on a preview", () => {
    const env = parseEnv({
      ...valid,
      BETTER_AUTH_URL: undefined,
      VERCEL_ENV: "preview",
      VERCEL_BRANCH_URL: "acca-git-master.example.app",
      VERCEL_URL: "acca-123.example.app",
    });
    expect(env.BETTER_AUTH_URL).toBe("https://acca-git-master.example.app");
  });

  it("keeps an explicit BETTER_AUTH_URL", () => {
    expect(
      parseEnv({
        ...valid,
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "x.app",
      }).BETTER_AUTH_URL,
    ).toBe(valid.BETTER_AUTH_URL);
  });
});
