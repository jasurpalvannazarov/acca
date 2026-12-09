"use server";

import { revalidatePath } from "next/cache";
import { examDateSchema } from "@/features/dashboard/schema";
import * as service from "@/features/dashboard/service";
import { requireUser, UnauthorizedError } from "@/lib/auth";
import { fail, ok, type Result } from "@/lib/result";

/** Saves the exam date ("YYYY-MM-DD") or clears it (null). Error keys under "dashboard.errors". */
export async function setExamDateAction(input: unknown): Promise<Result<null>> {
  const parsed = examDateSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  try {
    const user = await requireUser();
    await service.setExamDate(user.id, parsed.data.examDate);
    revalidatePath("/dashboard");
    return ok(null);
  } catch (error) {
    if (error instanceof UnauthorizedError) return fail("unauthorized");
    console.error("[dashboard/setExamDate]", error instanceof Error ? error.message : error);
    return fail("generic");
  }
}
