import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createUserSettings, getUserLocale, isSignUpOpen } from "@/features/auth/service";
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
        before: async () => {
          if (!(await isSignUpOpen())) {
            throw new APIError("FORBIDDEN", { message: "Sign-up is closed", code: SIGN_UP_CLOSED });
          }
        },
        after: async (user, context) => {
          const cookieHeader = context?.request?.headers.get("cookie") ?? context?.headers?.get("cookie");
          await createUserSettings(user.id, localeFromCookieHeader(cookieHeader));
        },
      },
    },
  },
  hooks: {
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

export type SessionUser = { id: string; name: string; email: string };

export class UnauthorizedError extends Error {
  readonly status = 401;

  constructor() {
    super("Unauthorized");
    this.name = "UnauthorizedError";
  }
}

/** The signed-in user, or null. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return { id: session.user.id, name: session.user.name, email: session.user.email };
}

/** For Server Actions and Route Handlers: the signed-in user, or an UnauthorizedError (401). */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

/** For pages and layouts: the signed-in user, or a redirect to /sign-in. */
export async function requirePageUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}
