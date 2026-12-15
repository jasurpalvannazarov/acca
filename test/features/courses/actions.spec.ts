import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
  service: {
    createCourse: vi.fn(),
    deleteCourse: vi.fn(),
    moveModule: vi.fn(),
    setModuleCompleted: vi.fn(),
  },
}));

const { UnauthorizedError, NotFoundError } = vi.hoisted(() => ({
  UnauthorizedError: class UnauthorizedError extends Error {},
  NotFoundError: class NotFoundError extends Error {},
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
// FEAT-14: requireAdmin behaves like the real one — the signed-in user, or 403 for a student.
const { ForbiddenError } = vi.hoisted(() => ({ ForbiddenError: class ForbiddenError extends Error {} }));
vi.mock("@/lib/auth", () => ({
  requireUser: mocks.requireUser,
  requireAdmin: async (): Promise<unknown> => {
    const user = (await mocks.requireUser()) as { role?: string };
    if (user.role === "student") throw new ForbiddenError();
    return user;
  },
  UnauthorizedError: UnauthorizedError,
  ForbiddenError,
}));
vi.mock("@/features/courses/service", () => ({ ...mocks.service, NotFoundError }));

import {
  createCourseAction,
  deleteCourseAction,
  moveModuleAction,
  setModuleCompletedAction,
} from "@/features/courses/actions";

describe("course actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "u1", name: "J", email: "j@example.com" });
  });

  it("creates a course for the signed-in user and revalidates the list", async () => {
    mocks.service.createCourse.mockResolvedValue({ id: "c1" });
    expect(await createCourseAction({ title: "FA", description: "" })).toEqual({
      success: true,
      data: { id: "c1" },
      error: null,
    });
    expect(mocks.service.createCourse).toHaveBeenCalledWith("u1", { title: "FA", description: null });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/courses");
  });

  it("rejects invalid input before touching auth or the service", async () => {
    expect(await createCourseAction({ title: "" })).toMatchObject({ success: false, error: "validation" });
    expect(mocks.requireUser).not.toHaveBeenCalled();
  });

  it("returns unauthorized when signed out", async () => {
    mocks.requireUser.mockRejectedValue(new UnauthorizedError());
    expect(await deleteCourseAction("c1")).toMatchObject({ success: false, error: "unauthorized" });
  });

  it("refuses a student with forbidden, but lets them mark a module complete (FEAT-14)", async () => {
    mocks.requireUser.mockResolvedValue({ id: "s1", name: "S", email: "s@example.com", role: "student" });
    expect(await deleteCourseAction("c1")).toMatchObject({ success: false, error: "forbidden" });
    expect(await createCourseAction({ title: "FA", description: "" })).toMatchObject({ error: "forbidden" });
    expect(mocks.service.deleteCourse).not.toHaveBeenCalled();
    expect(mocks.service.createCourse).not.toHaveBeenCalled();
    mocks.service.setModuleCompleted.mockResolvedValue({ courseId: "c1" });
    expect(await setModuleCompletedAction("m1", true)).toMatchObject({ success: true });
    expect(mocks.service.setModuleCompleted).toHaveBeenCalledWith("s1", "m1", true);
  });

  it("returns notFound for another user's course", async () => {
    mocks.service.deleteCourse.mockRejectedValue(new NotFoundError());
    expect(await deleteCourseAction("c1")).toMatchObject({ success: false, error: "notFound" });
  });

  it("validates the move direction and completion flag", async () => {
    expect(await moveModuleAction("m1", "left")).toMatchObject({ error: "validation" });
    expect(await setModuleCompletedAction("m1", "yes")).toMatchObject({ error: "validation" });
    mocks.service.moveModule.mockResolvedValue(true);
    expect(await moveModuleAction("m1", "down")).toEqual({ success: true, data: { moved: true }, error: null });
  });

  it("hides unexpected errors behind a generic message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.service.setModuleCompleted.mockRejectedValue(new Error("db down"));
    expect(await setModuleCompletedAction("m1", true)).toMatchObject({ success: false, error: "generic" });
  });
});
