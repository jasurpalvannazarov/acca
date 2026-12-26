import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const errors = vi.hoisted(() => ({
  UnauthorizedError: class UnauthorizedError extends Error {},
  ForbiddenError: class ForbiddenError extends Error {},
  EmailTakenError: class EmailTakenError extends Error {},
  StudentNotFoundError: class StudentNotFoundError extends Error {},
}));
const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  service: { createStudent: vi.fn(), resetStudentPassword: vi.fn() },
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth", () => ({
  requireAdmin: mocks.requireAdmin,
  UnauthorizedError: errors.UnauthorizedError,
  ForbiddenError: errors.ForbiddenError,
}));
vi.mock("@/features/admin/service", () => ({
  ...mocks.service,
  EmailTakenError: errors.EmailTakenError,
  StudentNotFoundError: errors.StudentNotFoundError,
}));

import { createStudentAction, resetStudentPasswordAction } from "@/features/admin/actions";

const student = { login: "Aziza", password: "abcd1234" };

describe("admin actions (FEAT-14)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("STUDENTS_SECTION", "on");
    mocks.requireAdmin.mockResolvedValue({ id: "admin1", role: "admin" });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("refuses everything while the students section is turned off (developer, 2026-12-26)", async () => {
    vi.stubEnv("STUDENTS_SECTION", "");
    expect(await createStudentAction(student)).toMatchObject({ success: false, error: "forbidden" });
    expect(await resetStudentPasswordAction("s1", { password: "abcd1234" })).toMatchObject({
      success: false,
      error: "forbidden",
    });
    expect(mocks.service.createStudent).not.toHaveBeenCalled();
    expect(mocks.service.resetStudentPassword).not.toHaveBeenCalled();
  });

  it("creates a student and refreshes the list", async () => {
    mocks.service.createStudent.mockResolvedValue({ id: "s1" });
    expect(await createStudentAction(student)).toEqual({ success: true, data: { id: "s1" }, error: null });
    expect(mocks.service.createStudent).toHaveBeenCalledWith({ login: "aziza", password: "abcd1234" });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/users");
  });

  it("validates before checking the role, and refuses a student with forbidden", async () => {
    expect(await createStudentAction({ ...student, password: "short" })).toMatchObject({ error: "validation" });
    expect(mocks.requireAdmin).not.toHaveBeenCalled();
    mocks.requireAdmin.mockRejectedValue(new errors.ForbiddenError());
    expect(await createStudentAction(student)).toMatchObject({ success: false, error: "forbidden" });
    expect(await resetStudentPasswordAction("s1", { password: "abcd1234" })).toMatchObject({ error: "forbidden" });
    expect(mocks.service.createStudent).not.toHaveBeenCalled();
    expect(mocks.service.resetStudentPassword).not.toHaveBeenCalled();
  });

  it("maps a taken email, a missing student and a signed-out admin to their keys", async () => {
    mocks.service.createStudent.mockRejectedValue(new errors.EmailTakenError());
    expect(await createStudentAction(student)).toMatchObject({ error: "emailTaken" });
    mocks.service.resetStudentPassword.mockRejectedValue(new errors.StudentNotFoundError());
    expect(await resetStudentPasswordAction("s9", { password: "abcd1234" })).toMatchObject({ error: "notFound" });
    mocks.requireAdmin.mockRejectedValue(new errors.UnauthorizedError());
    expect(await resetStudentPasswordAction("s1", { password: "abcd1234" })).toMatchObject({ error: "unauthorized" });
  });

  it("never logs the password when something unexpected fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.service.resetStudentPassword.mockRejectedValue(new Error("db down abcd1234"));
    expect(await resetStudentPasswordAction("s1", { password: "abcd1234" })).toMatchObject({ error: "generic" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("abcd1234");
    log.mockRestore();
  });
});
