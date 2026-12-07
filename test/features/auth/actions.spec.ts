import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  set: vi.fn(),
  getCurrentUser: vi.fn(),
  setUserLocale: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: mocks.set }) }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/features/auth/service", () => ({ setUserLocale: mocks.setUserLocale }));

import { setLocaleAction } from "@/features/auth/actions";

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
