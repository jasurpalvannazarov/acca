import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createUserSettings, getUserLocale, isSignUpOpen, promoteFirstAccount } from "@/features/auth/service";
import { LOCALE_COOKIE, localeFromCookieHeader } from "@/i18n/locales";
import { createAuthStorage } from "@/lib/auth-storage";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { redis } from "@/lib/redis";

export const SIGN_UP_CLOSED = "SIGN_UP_CLOSED";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(db, { provider: "postgresql" }),
  secondaryStorage: createAuthStorage(redis),
  session: {
    // Postgres keeps every session too, so sign-in keeps working when Redis is down.
    storeSessionInDatabase: true,
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  rateLimit: {
    enabled: true,
    storage: "secondary-storage",
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user, context) => {
          const cookieHeader = context?.request?.headers.get("cookie") ?? context?.headers?.get("cookie");
          await createUserSettings(user.id, localeFromCookieHeader(cookieHeader));
          await promoteFirstAccount(user.id);
        },
      },
    },
  },
  hooks: {
    // Self sign-up is open only while no account exists; later accounts are students the admin creates (FEAT-14).
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" && !(await isSignUpOpen())) {
        throw new APIError("FORBIDDEN", { message: "Sign-up is closed", code: SIGN_UP_CLOSED });
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      // Carry the saved interface language to this browser after sign-in.
      if (ctx.path !== "/sign-in/email") return;
      const userId = ctx.context.newSession?.user.id;
      if (!userId) return;
      const locale = await getUserLocale(userId);
      if (locale) ctx.setCookie(LOCALE_COOKIE, locale, { path: "/", maxAge: ONE_YEAR_SECONDS, sameSite: "lax" });
    }),
  },
  plugins: [nextCookies()],
});

export type Role = "admin" | "student";

export type SessionUser = { id: string; name: string; email: string; role: Role };

export class UnauthorizedError extends Error {
  readonly status = 401;

  constructor() {
    super("Unauthorized");
    this.name = "UnauthorizedError";
  }
}

/** Thrown when a signed-in student calls something only the admin may do (403). */
export class ForbiddenError extends Error {
  readonly status = 403;

  constructor() {
    super("Forbidden");
    this.name = "ForbiddenError";
  }
}

/** The signed-in user with their role, or null. The role is read from the database, never from the session cache. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  // FEAT-14: role and name come from the database — the name a student gives at first sign-in shows at once.
  const account = await db.user.findUnique({ where: { id: session.user.id }, select: { role: true, name: true } });
  if (!account) return null;
  return { id: session.user.id, name: account.name, email: session.user.email, role: account.role };
}

/** For Server Actions and Route Handlers: the signed-in user, or an UnauthorizedError (401). */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

/** For pages and layouts: the signed-in user, or a redirect to /sign-in. A student without a name is asked first. */
export async function requirePageUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** For admin Server Actions: the signed-in admin; 401 when signed out, 403 for a student. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new ForbiddenError();
  return user;
}

/** For admin pages: the signed-in admin; a student is sent to the dashboard. */
export async function requirePageAdmin(): Promise<SessionUser> {
  const user = await requirePageUser();
  if (user.role !== "admin") redirect("/");
  return user;
}

/** Thrown when an account with this email already exists. */
export class EmailTakenError extends Error {
  constructor() {
    super("Email taken");
    this.name = "EmailTakenError";
  }
}

/**
 * FEAT-14: creates a student account with an email + password login, through Better Auth's own adapter and password
 * hashing (the same steps its admin plugin takes). Only admin actions call this.
 */
export async function createStudentLogin(values: { name: string; email: string; password: string }): Promise<{
  id: string;
}> {
  const ctx = await auth.$context;
  const email = values.email.toLowerCase();
  if (await ctx.internalAdapter.findUserByEmail(email)) throw new EmailTakenError();
  const hash = await ctx.password.hash(values.password);
  const user = await ctx.internalAdapter.createUser(
    { name: values.name, email, emailVerified: false },
    { method: "admin" },
  );
  await ctx.internalAdapter.linkAccount({
    providerId: "credential",
    accountId: user.id,
    password: hash,
    userId: user.id,
  });
  return { id: user.id };
}

/** FEAT-14: sets a new password for the account and ends all its sessions, so the old password stops working. */
export async function resetLoginPassword(userId: string, password: string): Promise<void> {
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(password);
  if (await ctx.internalAdapter.findCredentialAccount(userId)) await ctx.internalAdapter.updatePassword(userId, hash);
  else await ctx.internalAdapter.linkAccount({ providerId: "credential", accountId: userId, password: hash, userId });
  await ctx.internalAdapter.deleteUserSessions(userId);
}
