import { describe, expect, it } from "vitest";
import { defaultLocale, isLocale, localeFromCookieHeader } from "@/i18n/locales";

describe("locales", () => {
  it("defaults to Uzbek", () => {
    expect(defaultLocale).toBe("uz");
  });

  it("accepts only uz, ru and en", () => {
    expect(["uz", "ru", "en"].every(isLocale)).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("reads the locale cookie from a Cookie header", () => {
    expect(localeFromCookieHeader("a=1; NEXT_LOCALE=ru; b=2")).toBe("ru");
    expect(localeFromCookieHeader("NEXT_LOCALE=fr")).toBeNull();
    expect(localeFromCookieHeader(null)).toBeNull();
  });
});
