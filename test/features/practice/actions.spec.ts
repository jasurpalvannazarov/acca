import { beforeEach, describe, expect, it, vi } from "vitest";

const { UnauthorizedError, NotFoundError, ImportFileError } = vi.hoisted(() => ({
  UnauthorizedError: class UnauthorizedError extends Error {},
  NotFoundError: class NotFoundError extends Error {},
  ImportFileError: class ImportFileError extends Error {
    constructor(public readonly key: string) {
      super(key);
    }
  },
}));
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  service: { answerQuestion: vi.fn(), previewImport: vi.fn(), confirmImport: vi.fn(), createQuestion: vi.fn() },
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next-intl/server", () => ({ getLocale: vi.fn().mockResolvedValue("en") }));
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
vi.mock("@/features/practice/service", () => ({ ...mocks.service, NotFoundError, ImportFileError }));

import {
  answerQuestionAction,
  confirmImportAction,
  createQuestionAction,
  previewImportAction,
} from "@/features/practice/actions";

function upload(name: string, size = 10): FormData {
  const form = new FormData();
  form.set("moduleId", "m1");
  form.set("file", new File([new Uint8Array(size)], name));
  return form;
}

describe("practice actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "u1", name: "J", email: "j@example.com" });
  });

  it("rejects an invalid question before touching the service", async () => {
    expect(
      await createQuestionAction("m1", {
        type: "single",
        prompt: "Q",
        options: ["A"],
        correct: [0],
        numberAnswer: "",
        explanation: "",
      }),
    ).toMatchObject({
      error: "validation",
    });
    expect(mocks.service.createQuestion).not.toHaveBeenCalled();
  });

  it("returns the server's feedback for an answer", async () => {
    mocks.service.answerQuestion.mockResolvedValue({
      isCorrect: true,
      correctOptionIds: ["a"],
      numberAnswer: null,
      explanation: null,
    });
    expect((await answerQuestionAction("q1", { optionIds: ["a"], number: null })).data?.isCorrect).toBe(true);
    expect(await answerQuestionAction("q1", { optionIds: "a" })).toMatchObject({ error: "validation" });
  });

  it("checks file type and size before parsing", async () => {
    expect(await previewImportAction(upload("q.pdf"))).toMatchObject({ error: "fileType" });
    expect(await previewImportAction(upload("q.xlsx", 2 * 1024 * 1024 + 1))).toMatchObject({ error: "fileTooLarge" });
    expect(mocks.service.previewImport).not.toHaveBeenCalled();
  });

  it("passes import file errors through as keys", async () => {
    mocks.service.confirmImport.mockRejectedValue(new ImportFileError("rowsInvalid"));
    expect(await confirmImportAction(upload("q.csv"))).toMatchObject({ success: false, error: "rowsInvalid" });
  });

  it("returns unauthorized when signed out", async () => {
    mocks.requireUser.mockRejectedValue(new UnauthorizedError());
    expect(await previewImportAction(upload("q.csv"))).toMatchObject({ error: "unauthorized" });
  });
});
