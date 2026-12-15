"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import {
  answerSchema,
  IMPORT_MAX_BYTES,
  questionInputSchema,
  type AnswerFeedback,
  type ImportPreview,
} from "@/features/practice/schema";
import * as service from "@/features/practice/service";
import { ForbiddenError, requireAdmin, requireUser, UnauthorizedError } from "@/lib/auth";
import { fail, ok, type Result } from "@/lib/result";
import { z } from "zod";

const idSchema = z.string().min(1).max(64);

/** Error keys (under "practice.errors") the UI translates; import file errors use their own keys. */
function handleError(operation: string, error: unknown): Result<never> {
  if (error instanceof UnauthorizedError) return fail("unauthorized");
  if (error instanceof ForbiddenError) return fail("forbidden");
  if (error instanceof service.NotFoundError) return fail("notFound");
  if (error instanceof service.ImportFileError) return fail(error.key);
  console.error(`[practice/${operation}]`, error instanceof Error ? error.message : error);
  return fail("generic");
}

function revalidateModule(): void {
  revalidatePath("/courses", "layout");
}

export async function createQuestionAction(moduleId: unknown, input: unknown): Promise<Result<{ id: string }>> {
  const id = idSchema.safeParse(moduleId);
  const parsed = questionInputSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    const user = await requireAdmin();
    const question = await service.createQuestion(user.id, id.data, parsed.data);
    revalidateModule();
    return ok(question);
  } catch (error) {
    return handleError("createQuestion", error);
  }
}

export async function updateQuestionAction(questionId: unknown, input: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(questionId);
  const parsed = questionInputSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    const user = await requireAdmin();
    await service.updateQuestion(user.id, id.data, parsed.data);
    revalidateModule();
    return ok(null);
  } catch (error) {
    return handleError("updateQuestion", error);
  }
}

export async function deleteQuestionAction(questionId: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(questionId);
  if (!id.success) return fail("validation");
  try {
    const user = await requireAdmin();
    await service.deleteQuestion(user.id, id.data);
    revalidateModule();
    return ok(null);
  } catch (error) {
    return handleError("deleteQuestion", error);
  }
}

export async function answerQuestionAction(questionId: unknown, answer: unknown): Promise<Result<AnswerFeedback>> {
  const id = idSchema.safeParse(questionId);
  const parsed = answerSchema.safeParse(answer);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    const user = await requireUser();
    return ok(await service.answerQuestion(user.id, id.data, parsed.data, await getLocale()));
  } catch (error) {
    return handleError("answerQuestion", error);
  }
}

/** Reads and checks the uploaded file from FormData (`moduleId`, `file`). */
async function readUpload(form: FormData): Promise<{ moduleId: string; name: string; bytes: Buffer } | string> {
  const moduleId = idSchema.safeParse(form.get("moduleId"));
  const file = form.get("file");
  if (!moduleId.success || !(file instanceof File)) return "validation";
  if (!/\.(xlsx|csv)$/i.test(file.name)) return "fileType";
  if (file.size > IMPORT_MAX_BYTES) return "fileTooLarge";
  return { moduleId: moduleId.data, name: file.name, bytes: Buffer.from(await file.arrayBuffer()) };
}

export async function previewImportAction(form: FormData): Promise<Result<ImportPreview>> {
  const upload = await readUpload(form);
  if (typeof upload === "string") return fail(upload);
  try {
    const user = await requireAdmin();
    return ok(await service.previewImport(user.id, upload.moduleId, upload.name, upload.bytes));
  } catch (error) {
    return handleError("previewImport", error);
  }
}

export async function confirmImportAction(form: FormData): Promise<Result<{ count: number }>> {
  const upload = await readUpload(form);
  if (typeof upload === "string") return fail(upload);
  try {
    const user = await requireAdmin();
    const result = await service.confirmImport(user.id, upload.moduleId, upload.name, upload.bytes);
    revalidateModule();
    return ok(result);
  } catch (error) {
    return handleError("confirmImport", error);
  }
}
