import "server-only";
import { nextStepLink } from "@/features/courses/schema";
import { getLearningPath } from "@/features/courses/service";
import { titleTranslation } from "@/lib/content-locale";
import { readableCourse } from "@/lib/access";
import { db } from "@/lib/db";
import { isPassed, percentOf } from "@/lib/percent";
import {
  pickWeakAreas,
  type CourseProgress,
  type DashboardData,
  type RecentScore,
  type WeakArea,
} from "@/features/dashboard/schema";

const RECENT_SCORES = 5;

async function courseProgress(userId: string, locale: string): Promise<CourseProgress[]> {
  const courses = await db.course.findMany({
    where: readableCourse(userId),
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      title: true,
      titleI18n: true,
      modules: {
        orderBy: { position: "asc" },
        select: { id: true, title: true, completions: { where: { userId }, select: { id: true } } },
      },
    },
  });
  return courses.map((course) => {
    const completed = course.modules.filter((m) => m.completions.length > 0).length;
    return {
      id: course.id,
      title: course.title,
      titleTr: titleTranslation(course.titleI18n, locale),
      completed,
      total: course.modules.length,
      percent: percentOf(completed, course.modules.length),
      next: null,
    };
  });
}

async function recentScores(userId: string, locale: string): Promise<RecentScore[]> {
  const attempts = await db.examAttempt.findMany({
    where: { userId, submittedAt: { not: null } },
    orderBy: { submittedAt: "desc" },
    take: RECENT_SCORES,
    select: {
      id: true,
      submittedAt: true,
      score: true,
      total: true,
      mockExam: { select: { id: true, title: true, titleI18n: true, passPercent: true } },
      answers: { where: { marked: false }, select: { id: true }, take: 1 },
    },
  });
  return attempts.map((a) => ({
    attemptId: a.id,
    examId: a.mockExam.id,
    title: a.mockExam.title,
    titleTr: titleTranslation(a.mockExam.titleI18n, locale),
    submittedAt: (a.submittedAt ?? new Date(0)).toISOString(),
    percent: percentOf(a.score ?? 0, a.total),
    passed: isPassed(a.score ?? 0, a.total, a.mockExam.passPercent),
    pending: a.answers.length > 0,
  }));
}

async function weakAreas(userId: string, locale: string): Promise<WeakArea[]> {
  const attempts = await db.practiceAttempt.findMany({
    where: { userId },
    select: {
      isCorrect: true,
      question: {
        select: {
          module: {
            select: {
              id: true,
              title: true,
              titleI18n: true,
              course: { select: { id: true, title: true } },
            },
          },
        },
      },
    },
  });
  return pickWeakAreas(
    attempts.map(({ isCorrect, question }) => ({
      isCorrect,
      moduleId: question.module.id,
      moduleTitle: question.module.title,
      moduleTitleTr: titleTranslation(question.module.titleI18n, locale),
      courseId: question.module.course.id,
      courseTitle: question.module.course.title,
    })),
  );
}

/** Everything the dashboard shows, read for the signed-in owner only. */
export async function getDashboard(userId: string, locale: string = "en"): Promise<DashboardData> {
  const [progress, scores, weak, settings] = await Promise.all([
    courseProgress(userId, locale),
    recentScores(userId, locale),
    weakAreas(userId, locale),
    db.userSettings.findUnique({ where: { userId }, select: { examDate: true } }),
  ]);
  // The next step comes from each course's learning path (FEAT-09), through the courses service.
  const courses = await Promise.all(
    progress.map(async (course) => ({
      ...course,
      next: nextStepLink(course.id, await getLearningPath(userId, course.id, locale)),
    })),
  );
  return {
    courses,
    recentScores: scores,
    weakAreas: weak,
    // @db.Date comes back as UTC midnight, so the ISO date part is the stored calendar date.
    examDate: settings?.examDate ? settings.examDate.toISOString().slice(0, 10) : null,
  };
}

/** Sets (or clears, with null) the real ACCA exam date. */
export async function setExamDate(userId: string, examDate: string | null): Promise<void> {
  const value = examDate ? new Date(`${examDate}T00:00:00Z`) : null;
  await db.userSettings.upsert({
    where: { userId },
    create: { userId, examDate: value },
    update: { examDate: value },
  });
}
