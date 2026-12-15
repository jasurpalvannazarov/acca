import "server-only";
import { createStudentLogin, EmailTakenError, resetLoginPassword } from "@/lib/auth";
import { titleTranslation } from "@/lib/content-locale";
import { db } from "@/lib/db";
import { displayLogin, loginToEmail } from "@/lib/login";
import { isPassed, percentOf } from "@/lib/percent";
import type { StudentResults, StudentRow, StudentValues } from "@/features/admin/schema";

export { EmailTakenError };

/** The account is not a student (missing, or the admin) — shown as 404. */
export class StudentNotFoundError extends Error {
  constructor() {
    super("Student not found");
    this.name = "StudentNotFoundError";
  }
}

const FINISHED = { submittedAt: { not: null } } as const;

/** Every student, oldest first, with how many exams they finished and their newest result. */
export async function listStudents(): Promise<StudentRow[]> {
  const students = await db.user.findMany({
    where: { role: "student" },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      _count: { select: { examAttempts: { where: FINISHED } } },
      examAttempts: {
        where: FINISHED,
        orderBy: { submittedAt: "desc" },
        take: 1,
        select: {
          score: true,
          total: true,
          submittedAt: true,
          mockExam: { select: { title: true, passPercent: true } },
          // BUG-14-c: written answers still to self-mark make the result pending, as on the results page.
          answers: { where: { marked: false }, select: { id: true }, take: 1 },
        },
      },
    },
  });
  return students.map((s) => {
    const last = s.examAttempts[0];
    return {
      id: s.id,
      name: s.name,
      login: displayLogin(s.email),
      createdAt: s.createdAt.toISOString(),
      finished: s._count.examAttempts,
      last: last
        ? {
            title: last.mockExam.title,
            percent: percentOf(last.score ?? 0, last.total),
            passed: isPassed(last.score ?? 0, last.total, last.mockExam.passPercent),
            pending: last.answers.length > 0,
            submittedAt: (last.submittedAt ?? new Date(0)).toISOString(),
          }
        : null,
    };
  });
}

async function studentById(studentId: string): Promise<{ id: string; name: string; login: string }> {
  const student = await db.user.findFirst({
    where: { id: studentId, role: "student" },
    select: { id: true, name: true, email: true },
  });
  if (!student) throw new StudentNotFoundError();
  return { id: student.id, name: student.name, login: displayLogin(student.email) };
}

/** A student's finished mock exams and tests, newest first. */
export async function getStudentResults(studentId: string, locale: string = "en"): Promise<StudentResults> {
  const student = await studentById(studentId);
  const attempts = await db.examAttempt.findMany({
    where: { userId: student.id, ...FINISHED },
    orderBy: { submittedAt: "desc" },
    select: {
      id: true,
      score: true,
      total: true,
      submittedAt: true,
      mockExam: { select: { id: true, title: true, titleI18n: true, kind: true, passPercent: true } },
      answers: { where: { marked: false }, select: { id: true }, take: 1 },
    },
  });
  return {
    student,
    results: attempts.map((a) => ({
      attemptId: a.id,
      examId: a.mockExam.id,
      title: a.mockExam.title,
      titleTr: titleTranslation(a.mockExam.titleI18n, locale),
      kind: a.mockExam.kind,
      submittedAt: (a.submittedAt ?? new Date(0)).toISOString(),
      score: a.score ?? 0,
      total: a.total,
      percent: percentOf(a.score ?? 0, a.total),
      passed: isPassed(a.score ?? 0, a.total, a.mockExam.passPercent),
      pending: a.answers.length > 0,
    })),
  };
}

/** The student the attempt belongs to (for the admin's read-only result view); 404 for anyone else's. */
export async function studentOfAttempt(studentId: string, attemptId: string): Promise<{ id: string; name: string }> {
  const student = await studentById(studentId);
  const owned = await db.examAttempt.count({ where: { id: attemptId, userId: student.id } });
  if (owned === 0) throw new StudentNotFoundError();
  return { id: student.id, name: student.name || student.login };
}

/**
 * Creates a student account from a login and a password; the admin hands both to the person, who gives their name at
 * first sign-in (FEAT-14). The name stays empty until then.
 */
export async function createStudent(values: StudentValues): Promise<{ id: string }> {
  return createStudentLogin({ name: "", email: loginToEmail(values.login), password: values.password });
}

/** Sets a new password for a student; their sessions end, so the old password no longer works. */
export async function resetStudentPassword(studentId: string, password: string): Promise<void> {
  const student = await studentById(studentId);
  await resetLoginPassword(student.id, password);
}
