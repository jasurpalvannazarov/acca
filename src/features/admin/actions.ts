"use server";

import { revalidatePath } from "next/cache";
import { passwordInputSchema, studentIdSchema, studentInputSchema } from "@/features/admin/schema";
import * as service from "@/features/admin/service";
import { ForbiddenError, requireAdmin, UnauthorizedError } from "@/lib/auth";
import { fail, ok, type Result } from "@/lib/result";
import { studentsSectionOn } from "@/lib/sections";

/** Error keys (under "admin.errors") the UI translates. */
export type AdminActionError = "validation" | "unauthorized" | "forbidden" | "emailTaken" | "notFound" | "generic";

function handleError(operation: string, error: unknown): Result<never> {
  if (error instanceof UnauthorizedError) return fail("unauthorized");
  if (error instanceof ForbiddenError) return fail("forbidden");
  if (error instanceof service.EmailTakenError) return fail("emailTaken");
  if (error instanceof service.StudentNotFoundError) return fail("notFound");
  // Never log the input: it holds a password.
  console.error(`[admin/${operation}]`, error instanceof Error ? error.name : "unknown error");
  return fail("generic");
}

export async function createStudentAction(input: unknown): Promise<Result<{ id: string }>> {
  if (!studentsSectionOn()) return fail("forbidden");
  const parsed = studentInputSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  try {
    await requireAdmin();
    const student = await service.createStudent(parsed.data);
    revalidatePath("/admin/users");
    return ok(student);
  } catch (error) {
    return handleError("createStudent", error);
  }
}

export async function resetStudentPasswordAction(studentId: unknown, input: unknown): Promise<Result<null>> {
  if (!studentsSectionOn()) return fail("forbidden");
  const id = studentIdSchema.safeParse(studentId);
  const parsed = passwordInputSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    await requireAdmin();
    await service.resetStudentPassword(id.data, parsed.data.password);
    return ok(null);
  } catch (error) {
    return handleError("resetStudentPassword", error);
  }
}
