import { z } from "zod";
import { percentOf } from "@/lib/percent";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A calendar date "YYYY-MM-DD" that really exists (no 2027-02-30), between 2000 and 2100. */
export function isCalendarDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    year >= 2000 &&
    year <= 2100 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** `null` clears the exam date. */
export const examDateSchema = z.object({
  examDate: z.string().refine(isCalendarDate, { message: "dateInvalid" }).nullable(),
});
export type ExamDateInput = z.infer<typeof examDateSchema>;

export type CourseProgress = {
  id: string;
  title: string;
  /** FEAT-11: translation shown under the English title. */
  titleTr: string | null;
  completed: number;
  total: number;
  percent: number;
  /** The recommended next step of the learning path (lesson, section test or mock); null when all is done. */
  next: { title: string; titleTr: string | null; href: string } | null;
};

export type RecentScore = {
  attemptId: string;
  examId: string;
  title: string;
  titleTr: string | null;
  submittedAt: string;
  percent: number;
  passed: boolean;
  /** Written answers still to self-mark: the score is not final yet. */
  pending: boolean;
};

export type WeakArea = {
  moduleId: string;
  moduleTitle: string;
  moduleTitleTr: string | null;
  courseId: string;
  courseTitle: string;
  correct: number;
  total: number;
  accuracy: number;
};

export type DashboardData = {
  courses: CourseProgress[];
  recentScores: RecentScore[];
  weakAreas: WeakArea[];
  examDate: string | null;
};

type ModuleRef = {
  moduleId: string;
  moduleTitle: string;
  moduleTitleTr: string | null;
  courseId: string;
  courseTitle: string;
};

/**
 * The modules with the lowest practice accuracy (correct ÷ total attempts); only modules with at least one attempt.
 * Ties: more attempts first (the weakness is better established), then title.
 */
export function pickWeakAreas(attempts: (ModuleRef & { isCorrect: boolean })[], limit = 3): WeakArea[] {
  const byModule = new Map<string, WeakArea>();
  for (const a of attempts) {
    const row = byModule.get(a.moduleId) ?? { ...a, correct: 0, total: 0, accuracy: 0 };
    const next = { ...row, correct: row.correct + (a.isCorrect ? 1 : 0), total: row.total + 1 };
    byModule.set(a.moduleId, { ...next, accuracy: percentOf(next.correct, next.total) });
  }
  return [...byModule.values()]
    .map(({ moduleId, moduleTitle, moduleTitleTr, courseId, courseTitle, correct, total, accuracy }) => ({
      moduleId,
      moduleTitle,
      moduleTitleTr,
      courseId,
      courseTitle,
      correct,
      total,
      accuracy,
    }))
    .sort(
      (a, b) =>
        a.correct / a.total - b.correct / b.total || b.total - a.total || a.moduleTitle.localeCompare(b.moduleTitle),
    )
    .slice(0, limit);
}

export type Countdown =
  | { kind: "none" }
  | { kind: "future"; days: number }
  | { kind: "today" }
  | { kind: "past"; days: number };

/** Whole days between the user's local today ("YYYY-MM-DD") and the exam date — calendar days, not hours. */
export function countdown(examDate: string | null, today: string): Countdown {
  if (!examDate || !isCalendarDate(examDate) || !isCalendarDate(today)) return { kind: "none" };
  const days = Math.round((Date.parse(`${examDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (days > 0) return { kind: "future", days };
  if (days === 0) return { kind: "today" };
  return { kind: "past", days: -days };
}

/** The local calendar date of `now` as "YYYY-MM-DD" (the browser's time zone). */
export function localDate(now: Date): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
