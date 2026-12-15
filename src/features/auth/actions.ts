"use server";

import { cookies } from "next/headers";
import { setUserLocale, setUserName } from "@/features/auth/service";
import { localeSchema, ownNameSchema } from "@/features/auth/schema";
import { LOCALE_COOKIE, type Locale } from "@/i18n/locales";
import { getCurrentUser, requireUser, UnauthorizedError } from "@/lib/auth";
import { fail, ok, type Result } from "@/lib/result";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Switches the interface language: always the cookie, and the saved setting when signed in. */
export async function setLocaleAction(input: unknown): Promise<Result<{ locale: Locale }>> {
  const parsed = localeSchema.safeParse(input);
  if (!parsed.success) return fail("Unsupported language");
  const locale = parsed.data;
  try {
    (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: ONE_YEAR_SECONDS, sameSite: "lax" });
    const user = await getCurrentUser();
    if (user) await setUserLocale(user.id, locale);
    return ok({ locale });
  } catch (error) {
    console.error("[auth/setLocale]", error instanceof Error ? error.message : error);
    return fail("Could not save the language");
  }
}

/** FEAT-14: saves the signed-in user's own name (asked once, right after a student's first sign-in). */
export async function setOwnNameAction(input: unknown): Promise<Result<null>> {
  const parsed = ownNameSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  try {
    const user = await requireUser();
    await setUserName(user.id, parsed.data.name);
    return ok(null);
  } catch (error) {
    if (error instanceof UnauthorizedError) return fail("unauthorized");
    console.error("[auth/setOwnName]", error instanceof Error ? error.message : error);
    return fail("generic");
  }
}
