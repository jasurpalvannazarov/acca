import "server-only";
import { db } from "@/lib/db";
import { defaultLocale, isLocale, type Locale } from "@/i18n/locales";

/** Sign-up is open only while no account exists (single-user app). */
export async function isSignUpOpen(): Promise<boolean> {
  return (await db.user.count()) === 0;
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
