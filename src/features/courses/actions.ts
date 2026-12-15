"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { courseInputSchema, idSchema, moduleInputSchema, moveDirectionSchema } from "@/features/courses/schema";
import * as service from "@/features/courses/service";
import { ForbiddenError, requireAdmin, requireUser, UnauthorizedError } from "@/lib/auth";
import { fail, ok, type Result } from "@/lib/result";

/** Error keys (under "courses.errors") the UI translates. */
export type CourseActionError = "validation" | "unauthorized" | "forbidden" | "notFound" | "generic";

function handleError(operation: string, error: unknown): Result<never> {
  if (error instanceof UnauthorizedError) return fail("unauthorized");
  if (error instanceof ForbiddenError) return fail("forbidden");
  if (error instanceof service.NotFoundError) return fail("notFound");
  console.error(`[courses/${operation}]`, error instanceof Error ? error.message : error);
  return fail("generic");
}

function revalidateCourses(courseId?: string): void {
  revalidatePath("/courses");
  if (courseId) revalidatePath(`/courses/${courseId}`, "layout");
  revalidatePath("/dashboard");
}

export async function createCourseAction(input: unknown): Promise<Result<{ id: string }>> {
  const parsed = courseInputSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  try {
    const user = await requireAdmin();
    const course = await service.createCourse(user.id, parsed.data);
    revalidateCourses();
    return ok(course);
  } catch (error) {
    return handleError("createCourse", error);
  }
}

export async function updateCourseAction(courseId: unknown, input: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(courseId);
  const parsed = courseInputSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    const user = await requireAdmin();
    await service.updateCourse(user.id, id.data, parsed.data);
    revalidateCourses(id.data);
    return ok(null);
  } catch (error) {
    return handleError("updateCourse", error);
  }
}

export async function deleteCourseAction(courseId: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(courseId);
  if (!id.success) return fail("validation");
  try {
    const user = await requireAdmin();
    await service.deleteCourse(user.id, id.data);
    revalidateCourses();
    return ok(null);
  } catch (error) {
    return handleError("deleteCourse", error);
  }
}

export async function createModuleAction(courseId: unknown, input: unknown): Promise<Result<{ id: string }>> {
  const id = idSchema.safeParse(courseId);
  const parsed = moduleInputSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    const user = await requireAdmin();
    const courseModule = await service.createModule(user.id, id.data, parsed.data);
    revalidateCourses(id.data);
    return ok(courseModule);
  } catch (error) {
    return handleError("createModule", error);
  }
}

export async function updateModuleAction(moduleId: unknown, input: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(moduleId);
  const parsed = moduleInputSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("validation");
  try {
    const user = await requireAdmin();
    const { courseId } = await service.updateModule(user.id, id.data, parsed.data);
    revalidateCourses(courseId);
    return ok(null);
  } catch (error) {
    return handleError("updateModule", error);
  }
}

export async function deleteModuleAction(moduleId: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(moduleId);
  if (!id.success) return fail("validation");
  try {
    const user = await requireAdmin();
    const { courseId } = await service.deleteModule(user.id, id.data);
    revalidateCourses(courseId);
    return ok(null);
  } catch (error) {
    return handleError("deleteModule", error);
  }
}

export async function moveModuleAction(moduleId: unknown, direction: unknown): Promise<Result<{ moved: boolean }>> {
  const id = idSchema.safeParse(moduleId);
  const dir = moveDirectionSchema.safeParse(direction);
  if (!id.success || !dir.success) return fail("validation");
  try {
    const user = await requireAdmin();
    const moved = await service.moveModule(user.id, id.data, dir.data);
    revalidatePath("/courses", "layout");
    return ok({ moved });
  } catch (error) {
    return handleError("moveModule", error);
  }
}

export async function setModuleCompletedAction(moduleId: unknown, completed: unknown): Promise<Result<null>> {
  const id = idSchema.safeParse(moduleId);
  const flag = z.boolean().safeParse(completed);
  if (!id.success || !flag.success) return fail("validation");
  try {
    const user = await requireUser();
    const { courseId } = await service.setModuleCompleted(user.id, id.data, flag.data);
    revalidateCourses(courseId);
    return ok(null);
  } catch (error) {
    return handleError("setModuleCompleted", error);
  }
}
