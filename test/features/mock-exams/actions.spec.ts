import { beforeEach, describe, expect, it, vi } from "vitest";

const errors = vi.hoisted(() => ({
  UnauthorizedError: class UnauthorizedError extends Error {},
  NotFoundError: class NotFoundError extends Error {},
  AttemptClosedError: class AttemptClosedError extends Error {},
  EmptyExamError: class EmptyExamError extends Error {},
}));
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  service: {
    createMockExam: vi.fn(),
    saveAnswer: vi.fn(),
    submitAttempt: vi.fn(),
    markWrittenAnswer: vi.fn(),
    startAttempt: vi.fn(),
  },
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// FEAT-14: requireAdmin behaves like the real one — the signed-in user, or 403 for a student.
const { ForbiddenError } = vi.hoisted(() => ({ ForbiddenError: class ForbiddenError extends Error {} }));
vi.mock("@/lib/auth", () => ({
  requireUser: mocks.requireUser,
  requireAdmin: async (): Promise<unknown> => {
    const user = (await mocks.requireUser()) as { role?: string };
    if (user.role === "student") throw new ForbiddenError();
    return user;
  },
  UnauthorizedError: errors.UnauthorizedError,
  ForbiddenError,
}));
vi.mock("@/features/mock-exams/service", () => ({
  ...mocks.service,
  NotFoundError: errors.NotFoundError,
  AttemptClosedError: errors.AttemptClosedError,
  EmptyExamError: errors.EmptyExamError,
}));

import {
  createMockExamAction,
  markWrittenAnswerAction,
  saveAnswerAction,
  startAttemptAction,
  submitAttemptAction,
} from "@/features/mock-exams/actions";

const answer = { questionId: "q1", optionIds: ["o1"], number: null, text: null };

describe("mock exam actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "u1", name: "J", email: "j@example.com" });
  });

  it("rejects an invalid exam before touching the service", async () => {
    expect(await createMockExamAction({ title: "", courseId: "c1" })).toMatchObject({
      success: false,
      error: "validation",
    });
    expect(mocks.service.createMockExam).not.toHaveBeenCalled();
  });

  it("creates an exam for the signed-in owner", async () => {
    mocks.service.createMockExam.mockResolvedValue({ id: "e1" });
    const result = await createMockExamAction({
      title: "FA",
      courseId: "c1",
      durationMinutes: 120,
      passPercent: 50,
      mode: "random",
      randomCount: 35,
      randomCases: 2,
      questionIds: [],
      caseIds: [],
    });
    expect(result).toEqual({ success: true, data: { id: "e1" }, error: null });
    expect(mocks.service.createMockExam.mock.calls[0]?.[0]).toBe("u1");
  });

  it("a student sits an exam but cannot build one (FEAT-14)", async () => {
    mocks.requireUser.mockResolvedValue({ id: "s1", name: "S", email: "s@example.com", role: "student" });
    const input = {
      title: "FA",
      courseId: "c1",
      durationMinutes: 120,
      passPercent: 50,
      mode: "random",
      randomCount: 35,
      randomCases: 2,
      questionIds: [],
      caseIds: [],
    };
    expect(await createMockExamAction(input)).toMatchObject({ success: false, error: "forbidden" });
    expect(mocks.service.createMockExam).not.toHaveBeenCalled();
    mocks.service.startAttempt.mockResolvedValue({ id: "a1" });
    expect(await startAttemptAction("e1")).toMatchObject({ success: true, data: { id: "a1" } });
    expect(mocks.service.startAttempt.mock.calls[0]?.[0]).toBe("s1");
  });

  it("reports a late answer as attemptClosed", async () => {
    mocks.service.saveAnswer.mockRejectedValue(new errors.AttemptClosedError());
    expect(await saveAnswerAction("a1", answer)).toMatchObject({ error: "attemptClosed" });
  });

  it("maps signed-out, missing and empty exams to their keys", async () => {
    mocks.requireUser.mockRejectedValue(new errors.UnauthorizedError());
    expect(await submitAttemptAction("a1")).toMatchObject({ error: "unauthorized" });
    mocks.requireUser.mockResolvedValue({ id: "u1" });
    mocks.service.submitAttempt.mockRejectedValue(new errors.NotFoundError());
    expect(await submitAttemptAction("a1")).toMatchObject({ error: "notFound" });
    mocks.service.startAttempt.mockRejectedValue(new errors.EmptyExamError());
    expect(await startAttemptAction("e1")).toMatchObject({ error: "noQuestions" });
  });

  it("validates written marks", async () => {
    expect(await markWrittenAnswerAction("a1", { questionId: "w", awarded: [-1] })).toMatchObject({
      error: "validation",
    });
    mocks.service.markWrittenAnswer.mockResolvedValue({ score: 8 });
    expect(await markWrittenAnswerAction("a1", { questionId: "w", awarded: [0, 1] })).toMatchObject({
      data: { score: 8 },
    });
  });
});
