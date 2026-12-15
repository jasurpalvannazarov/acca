import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  set: vi.fn(),
  getCurrentUser: vi.fn(),
  setUserLocale: vi.fn(),
  setUserName: vi.fn(),
  requireUser: vi.fn(),
}));
const { UnauthorizedError } = vi.hoisted(() => ({ UnauthorizedError: class UnauthorizedError extends Error {} }));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: mocks.set }) }));
vi.mock("@/lib/auth", () => ({
  getCurrentUser: mocks.getCurrentUser,
  requireUser: mocks.requireUser,
  UnauthorizedError,
}));
vi.mock("@/features/auth/service", () => ({ setUserLocale: mocks.setUserLocale, setUserName: mocks.setUserName }));

import { setLocaleAction, setOwnNameAction } from "@/features/auth/actions";

describe("setLocaleAction", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("sets the cookie and saves the language for a signed-in user", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "u1", name: "J", email: "j@example.com" });
    expect(await setLocaleAction("ru")).toEqual({ success: true, data: { locale: "ru" }, error: null });
    expect(mocks.set).toHaveBeenCalledWith("NEXT_LOCALE", "ru", expect.objectContaining({ path: "/" }));
    expect(mocks.setUserLocale).toHaveBeenCalledWith("u1", "ru");
  });

  it("only sets the cookie before sign-in", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);
    expect((await setLocaleAction("en")).success).toBe(true);
    expect(mocks.setUserLocale).not.toHaveBeenCalled();
  });

  it("rejects an unsupported language", async () => {
    expect(await setLocaleAction("de")).toEqual({ success: false, data: null, error: "Unsupported language" });
    expect(mocks.set).not.toHaveBeenCalled();
  });
});

describe("setOwnNameAction (FEAT-14)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("saves the signed-in student's own name, trimmed", async () => {
    mocks.requireUser.mockResolvedValue({ id: "s1", name: "", email: "d@students.invalid", role: "student" });
    expect(await setOwnNameAction({ name: "  Diyorbek Karimov " })).toEqual({ success: true, data: null, error: null });
    expect(mocks.setUserName).toHaveBeenCalledWith("s1", "Diyorbek Karimov");
  });

  it("refuses an empty name before touching auth, and a signed-out caller", async () => {
    expect(await setOwnNameAction({ name: " " })).toMatchObject({ success: false, error: "validation" });
    expect(mocks.requireUser).not.toHaveBeenCalled();
    mocks.requireUser.mockRejectedValue(new UnauthorizedError());
    expect(await setOwnNameAction({ name: "Aziza" })).toMatchObject({ success: false, error: "unauthorized" });
    expect(mocks.setUserName).not.toHaveBeenCalled();
  });
});
