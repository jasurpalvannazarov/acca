import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/**
 * FEAT-14: what a user may read. Content (courses, their modules, questions and lessons) is readable when it is the
 * user's own or part of a shared bank course; bank exams (seeded, `externalId`) of a shared course are readable too.
 * Writes keep checking plain ownership (`userId`), so a student can change nothing of the bank.
 * Per-user records (practice attempts, completions, exam attempts) are always filtered by `userId` separately.
 */
export function readableCourse(userId: string): Prisma.CourseWhereInput {
  return { OR: [{ userId }, { shared: true }] };
}

export function readableExam(userId: string): Prisma.MockExamWhereInput {
  return { OR: [{ userId }, { externalId: { not: null }, course: { shared: true } }] };
}
