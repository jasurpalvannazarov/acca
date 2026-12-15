import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  findUser: vi.fn(),
  ctx: {
    password: { hash: vi.fn(async (p: string) => `hashed:${p}`) },
    internalAdapter: {
      findUserByEmail: vi.fn(),
      createUser: vi.fn(),
      linkAccount: vi.fn(),
      findCredentialAccount: vi.fn(),
      updatePassword: vi.fn(),
      deleteUserSessions: vi.fn(),
    },
  },
  options: null as unknown as Record<string, unknown>,
  isSignUpOpen: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("better-auth", () => ({
  betterAuth: (options: Record<string, unknown>) => {
    mocks.options = options;
    return { api: { getSession: mocks.getSession }, $context: Promise.resolve(mocks.ctx) };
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
vi.mock("@/lib/db", () => ({ db: { user: { findUnique: mocks.findUser } } }));
vi.mock("@/lib/redis", () => ({ redis: {} }));
vi.mock("@/features/auth/service", () => ({
  isSignUpOpen: mocks.isSignUpOpen,
  createUserSettings: vi.fn(),
  getUserLocale: vi.fn(),
}));

import {
  createStudentLogin,
  EmailTakenError,
  ForbiddenError,
  resetLoginPassword,
  getCurrentUser,
  requireAdmin,
  requirePageAdmin,
  requirePageUser,
  requireUser,
  UnauthorizedError,
} from "@/lib/auth";

const session = { user: { id: "u1", name: "Jasur", email: "jasur@example.com", image: null } };

describe("auth helpers", () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.isSignUpOpen.mockReset();
    mocks.findUser.mockReset();
    mocks.findUser.mockResolvedValue({ role: "admin", name: "Jasur" });
  });

  it("returns the signed-in user with the role read from the database", async () => {
    mocks.getSession.mockResolvedValue(session);
    expect(await getCurrentUser()).toEqual({ id: "u1", name: "Jasur", email: "jasur@example.com", role: "admin" });
    expect(mocks.findUser).toHaveBeenCalledWith({ where: { id: "u1" }, select: { role: true, name: true } });
  });

  it("requireAdmin lets the admin through and refuses a student with 403 (FEAT-14)", async () => {
    mocks.getSession.mockResolvedValue(session);
    expect(await requireAdmin()).toMatchObject({ id: "u1", role: "admin" });
    mocks.findUser.mockResolvedValue({ role: "student", name: "" });
    const error = await requireAdmin().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ForbiddenError);
    expect((error as ForbiddenError).status).toBe(403);
    await expect(requirePageAdmin()).rejects.toThrow("REDIRECT:/");
  });

  it("treats a session whose account is gone as signed out", async () => {
    mocks.getSession.mockResolvedValue(session);
    mocks.findUser.mockResolvedValue(null);
    expect(await getCurrentUser()).toBeNull();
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
  // Self sign-up is guarded on the sign-up endpoint, so the admin can still create student accounts (FEAT-14).
  type Hooks = { before: (ctx: { path: string }) => Promise<void> };

  it("refuses self sign-up of a second user with 403 SIGN_UP_CLOSED", async () => {
    mocks.isSignUpOpen.mockResolvedValue(false);
    const hooks = mocks.options.hooks as Hooks;
    await expect(hooks.before({ path: "/sign-up/email" })).rejects.toMatchObject({
      status: "FORBIDDEN",
      body: { code: "SIGN_UP_CLOSED" },
    });
  });

  it("allows the first user, and leaves other endpoints alone", async () => {
    mocks.isSignUpOpen.mockResolvedValue(true);
    const hooks = mocks.options.hooks as Hooks;
    await expect(hooks.before({ path: "/sign-up/email" })).resolves.toBeUndefined();
    mocks.isSignUpOpen.mockResolvedValue(false);
    await expect(hooks.before({ path: "/sign-in/email" })).resolves.toBeUndefined();
  });

  it("keeps sessions in Postgres and rate-limits through Redis", () => {
    expect(mocks.options.session).toMatchObject({ storeSessionInDatabase: true });
    expect(mocks.options.rateLimit).toMatchObject({ enabled: true, storage: "secondary-storage" });
    expect(mocks.options.emailAndPassword).toMatchObject({ enabled: true, minPasswordLength: 8 });
  });
});

describe("student logins (FEAT-14)", () => {
  const adapter = mocks.ctx.internalAdapter;

  beforeEach(() => {
    Object.values(adapter).forEach((fn) => fn.mockReset());
  });

  it("creates the user with a hashed credential password", async () => {
    adapter.findUserByEmail.mockResolvedValue(null);
    adapter.createUser.mockResolvedValue({ id: "s1" });
    expect(await createStudentLogin({ name: "Aziza", email: "Aziza@Example.com", password: "abcd1234" })).toEqual({
      id: "s1",
    });
    expect(adapter.createUser).toHaveBeenCalledWith(
      { name: "Aziza", email: "aziza@example.com", emailVerified: false },
      { method: "admin" },
    );
    expect(adapter.linkAccount).toHaveBeenCalledWith({
      providerId: "credential",
      accountId: "s1",
      password: "hashed:abcd1234",
      userId: "s1",
    });
  });

  it("refuses an email that already has an account", async () => {
    adapter.findUserByEmail.mockResolvedValue({ user: { id: "x" } });
    await expect(
      createStudentLogin({ name: "A", email: "a@example.com", password: "abcd1234" }),
    ).rejects.toBeInstanceOf(EmailTakenError);
    expect(adapter.createUser).not.toHaveBeenCalled();
  });

  it("sets the new password and ends every session of the account", async () => {
    adapter.findCredentialAccount.mockResolvedValue({ id: "acc1" });
    await resetLoginPassword("s1", "newpass99");
    expect(adapter.updatePassword).toHaveBeenCalledWith("s1", "hashed:newpass99");
    expect(adapter.deleteUserSessions).toHaveBeenCalledWith("s1");
  });
});
