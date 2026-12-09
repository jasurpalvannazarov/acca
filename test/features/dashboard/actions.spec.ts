import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  UnauthorizedError: class UnauthorizedError extends Error {},
  requireUser: vi.fn(),
  setExamDate: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireUser: mocks.requireUser, UnauthorizedError: mocks.UnauthorizedError }));
vi.mock("@/features/dashboard/service", () => ({ setExamDate: mocks.setExamDate }));

import { setExamDateAction } from "@/features/dashboard/actions";

describe("setExamDateAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "u1" });
  });

  it("saves a valid date for the signed-in owner", async () => {
    expect(await setExamDateAction({ examDate: "2027-06-04" })).toEqual({ success: true, data: null, error: null });
    expect(mocks.setExamDate).toHaveBeenCalledWith("u1", "2027-06-04");
  });

  it("rejects an invalid date before touching the service, and a signed-out caller", async () => {
    expect(await setExamDateAction({ examDate: "2027-02-30" })).toMatchObject({ error: "validation" });
    expect(mocks.setExamDate).not.toHaveBeenCalled();
    mocks.requireUser.mockRejectedValue(new mocks.UnauthorizedError());
    expect(await setExamDateAction({ examDate: null })).toMatchObject({ error: "unauthorized" });
  });
});
