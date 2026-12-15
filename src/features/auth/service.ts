import "server-only";
import { db } from "@/lib/db";
import { defaultLocale, isLocale, type Locale } from "@/i18n/locales";

/** Sign-up is open only while no account exists (single-user app). */
export async function isSignUpOpen(): Promise<boolean> {
  return (await db.user.count()) === 0;
}

/**
 * FEAT-14: the account created by self sign-up while none existed is the admin. Later accounts are created by the
 * admin and stay students (the column default).
 */
export async function promoteFirstAccount(userId: string): Promise<void> {
  if ((await db.user.count()) === 1) await db.user.update({ where: { id: userId }, data: { role: "admin" } });
}

export async function createUserSettings(userId: string, locale: Locale | null): Promise<void> {
  await db.userSettings.upsert({
    where: { userId },
    create: { userId, locale: locale ?? defaultLocale },
    update: {},
  });
}

export async function getUserLocale(userId: string): Promise<Locale | null> {
  const settings = await db.userSettings.findUnique({ where: { userId }, select: { locale: true } });
  return isLocale(settings?.locale) ? settings.locale : null;
}

export async function setUserLocale(userId: string, locale: Locale): Promise<void> {
  await db.userSettings.upsert({
    where: { userId },
    create: { userId, locale },
    update: { locale },
  });
}

/** FEAT-14: the name a student gives at first sign-in (or changes later). */
export async function setUserName(userId: string, name: string): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { name } });
}
