"use server";

import { revalidatePath } from "next/cache";
import { examAnswerSchema, idSchema, markWrittenSchema, mockExamInputSchema } from "@/features/mock-exams/schema";
import * as service from "@/features/mock-exams/service";
import { ForbiddenError, requireAdmin, requireUser, UnauthorizedError } from "@/lib/auth";
import { fail, ok, type Result } from "@/lib/result";

/** Error keys (under "mockExams.errors") the UI translates. */
function handleError(operation: string, error: unknown): Result<never> {
  if (error instanceof UnauthorizedError) return fail("unauthorized");
  if (error instanceof ForbiddenError) return fail("forbidden");
  if (error instanceof service.NotFoundError) return fail("notFound");
  if (error instanceof service.AttemptClosedError) return fail("attemptClosed");
  if (error instanceof service.EmptyExamError) return fail("noQuestions");
  if (error instanceof service.ReadOnlyExamError) return fail("readOnly");
  if (error instanceof service.SeededExamError) return fail("seeded");
  console.error(`[mock-exams/${operation}]`, error instanceof Error ? error.message : error);
  return fail("generic");
}

function revalidateExams(): void {
  revalidatePath("/mock-exams", "layout");
}

export async function createMockExamAction(input: unknown): Promise<Result<{ id: string }>> {
  const parsed = mockExamInputSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  try {
    const user = await requireAdmin();
    const exam = await service.createMockExam(user.id, parsed.data);
    revalidateExams();
    return ok(exam);
  } catch (error) {
    return handleError("createMockExam", error);
  }
}

export async function updateMockExamAction(examId: unknown, input: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(examId);
  const parsed = mockExamInputSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    const user = await requireAdmin();
    await service.updateMockExam(user.id, id.data, parsed.data);
    revalidateExams();
    return ok(null);
  } catch (error) {
    return handleError("updateMockExam", error);
  }
}

export async function deleteMockExamAction(examId: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(examId);
  if (!id.success) return fail("validation");
  try {
    const user = await requireAdmin();
    await service.deleteMockExam(user.id, id.data);
    revalidateExams();
    return ok(null);
  } catch (error) {
    return handleError("deleteMockExam", error);
  }
}

export async function deleteAttemptAction(attemptId: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(attemptId);
  if (!id.success) return fail("validation");
  try {
    const user = await requireUser();
    await service.deleteAttempt(user.id, id.data);
    revalidateExams();
    return ok(null);
  } catch (error) {
    return handleError("deleteAttempt", error);
  }
}

export async function startAttemptAction(examId: unknown): Promise<Result<{ id: string }>> {
  const id = idSchema.safeParse(examId);
  if (!id.success) return fail("validation");
  try {
    const user = await requireUser();
    const attempt = await service.startAttempt(user.id, id.data);
    revalidateExams();
    return ok(attempt);
  } catch (error) {
    return handleError("startAttempt", error);
  }
}

export async function saveAnswerAction(attemptId: unknown, answer: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(attemptId);
  const parsed = examAnswerSchema.safeParse(answer);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    const user = await requireUser();
    await service.saveAnswer(user.id, id.data, parsed.data);
    return ok(null);
  } catch (error) {
    return handleError("saveAnswer", error);
  }
}

export async function submitAttemptAction(attemptId: unknown): Promise<Result<{ id: string }>> {
  const id = idSchema.safeParse(attemptId);
  if (!id.success) return fail("validation");
  try {
    const user = await requireUser();
    const attempt = await service.submitAttempt(user.id, id.data);
    revalidateExams();
    return ok(attempt);
  } catch (error) {
    return handleError("submitAttempt", error);
  }
}

export async function markWrittenAnswerAction(attemptId: unknown, input: unknown): Promise<Result<{ score: number }>> {
  const id = idSchema.safeParse(attemptId);
  const parsed = markWrittenSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    const user = await requireUser();
    const result = await service.markWrittenAnswer(user.id, id.data, parsed.data);
    revalidateExams();
    return ok(result);
  } catch (error) {
    return handleError("markWrittenAnswer", error);
  }
}
