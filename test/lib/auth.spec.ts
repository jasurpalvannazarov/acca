import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  options: null as unknown as Record<string, unknown>,
  isSignUpOpen: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("better-auth", () => ({
  betterAuth: (options: Record<string, unknown>) => {
    mocks.options = options;
    return { api: { getSession: mocks.getSession } };
  },
}));
vi.mock("better-auth/adapters/prisma", () => ({ prismaAdapter: () => ({}) }));
vi.mock("better-auth/api", () => ({
  APIError: class extends Error {
    constructor(
      public status: string,
      public body: { code: string },
    ) {
      super(status);
    }
  },
  createAuthMiddleware: (fn: unknown) => fn,
}));
vi.mock("better-auth/next-js", () => ({ nextCookies: () => ({}) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/redis", () => ({ redis: {} }));
vi.mock("@/features/auth/service", () => ({
  isSignUpOpen: mocks.isSignUpOpen,
  createUserSettings: vi.fn(),
  getUserLocale: vi.fn(),
}));

import { getCurrentUser, requirePageUser, requireUser, UnauthorizedError } from "@/lib/auth";

const session = { user: { id: "u1", name: "Jasur", email: "jasur@example.com", image: null } };

describe("auth helpers", () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.isSignUpOpen.mockReset();
  });

  it("returns the signed-in user", async () => {
    mocks.getSession.mockResolvedValue(session);
    expect(await getCurrentUser()).toEqual({ id: "u1", name: "Jasur", email: "jasur@example.com" });
  });

  it("requireUser throws a 401 UnauthorizedError when signed out", async () => {
    mocks.getSession.mockResolvedValue(null);
    const error = await requireUser().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UnauthorizedError);
    expect((error as UnauthorizedError).status).toBe(401);
  });

  it("requirePageUser redirects to /sign-in when signed out", async () => {
    mocks.getSession.mockResolvedValue(null);
    await expect(requirePageUser()).rejects.toThrow("REDIRECT:/sign-in");
  });
});

describe("auth configuration", () => {
  type Hooks = { user: { create: { before: () => Promise<void> } } };

  it("refuses to create a second user with 403 SIGN_UP_CLOSED", async () => {
    mocks.isSignUpOpen.mockResolvedValue(false);
    const hooks = mocks.options.databaseHooks as Hooks;
    await expect(hooks.user.create.before()).rejects.toMatchObject({
      status: "FORBIDDEN",
      body: { code: "SIGN_UP_CLOSED" },
    });
  });

  it("allows the first user", async () => {
    mocks.isSignUpOpen.mockResolvedValue(true);
    const hooks = mocks.options.databaseHooks as Hooks;
    await expect(hooks.user.create.before()).resolves.toBeUndefined();
  });

  it("keeps sessions in Postgres and rate-limits through Redis", () => {
    expect(mocks.options.session).toMatchObject({ storeSessionInDatabase: true });
    expect(mocks.options.rateLimit).toMatchObject({ enabled: true, storage: "secondary-storage" });
    expect(mocks.options.emailAndPassword).toMatchObject({ enabled: true, minPasswordLength: 8 });
  });
});
