import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  user: { count: vi.fn(), update: vi.fn() },
  userSettings: { upsert: vi.fn(), findUnique: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ db }));

import {
  createUserSettings,
  getUserLocale,
  isSignUpOpen,
  promoteFirstAccount,
  setUserLocale,
} from "@/features/auth/service";

describe("auth service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("keeps sign-up open while no account exists", async () => {
    db.user.count.mockResolvedValue(0);
    expect(await isSignUpOpen()).toBe(true);
  });

  it("closes sign-up once an account exists", async () => {
    db.user.count.mockResolvedValue(1);
    expect(await isSignUpOpen()).toBe(false);
  });

  it("makes the very first account the admin, and leaves later accounts students (FEAT-14)", async () => {
    db.user.count.mockResolvedValue(1);
    await promoteFirstAccount("u1");
    expect(db.user.update).toHaveBeenCalledWith({ where: { id: "u1" }, data: { role: "admin" } });
    db.user.update.mockClear();
    db.user.count.mockResolvedValue(2);
    await promoteFirstAccount("s1");
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("creates settings with the chosen language, or Uzbek", async () => {
    await createUserSettings("u1", "ru");
    await createUserSettings("u2", null);
    expect(db.userSettings.upsert.mock.calls[0]?.[0].create).toEqual({ userId: "u1", locale: "ru" });
    expect(db.userSettings.upsert.mock.calls[1]?.[0].create).toEqual({ userId: "u2", locale: "uz" });
  });

  it("reads and saves the user's language", async () => {
    db.userSettings.findUnique.mockResolvedValueOnce({ locale: "en" }).mockResolvedValueOnce(null);
    expect(await getUserLocale("u1")).toBe("en");
    expect(await getUserLocale("u1")).toBeNull();
    await setUserLocale("u1", "ru");
    expect(db.userSettings.upsert).toHaveBeenCalledWith(expect.objectContaining({ update: { locale: "ru" } }));
  });
});
