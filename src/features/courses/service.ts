import "server-only";
import { readableCourse, readableExam } from "@/lib/access";
import { db } from "@/lib/db";
import { titleTranslation } from "@/lib/content-locale";
import { isPassed, percentOf } from "@/lib/percent";
import type { Locale } from "@/i18n/locales";
import {
  completionPercent,
  type CourseDetail,
  type CourseSummary,
  buildLearningPath,
  type CourseValues,
  type LearningPath,
  type ModuleDetail,
  type ModuleInput,
  type MoveDirection,
} from "@/features/courses/schema";

/** Thrown when a course or module does not exist or belongs to someone else (shown as 404). */
export class NotFoundError extends Error {
  constructor() {
    super("Not found");
    this.name = "NotFoundError";
  }
}

type CourseRow = {
  id: string;
  title: string;
  titleI18n: unknown;
  description: string | null;
  modules: { id: string; title: string; titleI18n: unknown; position: number; completions: { id: string }[] }[];
};

function toDetail(course: CourseRow, locale: string): CourseDetail {
  const modules = course.modules.map((courseModule) => ({
    id: courseModule.id,
    title: courseModule.title,
    titleTr: titleTranslation(courseModule.titleI18n, locale),
    position: courseModule.position,
    completed: courseModule.completions.length > 0,
  }));
  const completedCount = modules.filter((courseModule) => courseModule.completed).length;
  return {
    id: course.id,
    title: course.title,
    titleTr: titleTranslation(course.titleI18n, locale),
    description: course.description,
    moduleCount: modules.length,
    completedCount,
    completionPercent: completionPercent(completedCount, modules.length),
    modules,
  };
}

function courseSelect(userId: string) {
  return {
    id: true,
    title: true,
    titleI18n: true,
    description: true,
    modules: {
      orderBy: { position: "asc" as const },
      select: {
        id: true,
        title: true,
        titleI18n: true,
        position: true,
        completions: { where: { userId }, select: { id: true } },
      },
    },
  };
}

export async function listCourses(userId: string, locale: string = "en"): Promise<CourseSummary[]> {
  const courses = await db.course.findMany({
    where: readableCourse(userId),
    orderBy: { createdAt: "asc" },
    select: courseSelect(userId),
  });
  return courses.map((course) => {
    const detail = toDetail(course, locale);
    return {
      id: detail.id,
      title: detail.title,
      titleTr: detail.titleTr,
      description: detail.description,
      moduleCount: detail.moduleCount,
      completedCount: detail.completedCount,
      completionPercent: detail.completionPercent,
    };
  });
}

export async function getCourse(userId: string, courseId: string, locale: string = "en"): Promise<CourseDetail> {
  const course = await db.course.findFirst({
    where: { AND: [{ id: courseId }, readableCourse(userId)] },
    select: courseSelect(userId),
  });
  if (!course) throw new NotFoundError();
  return toDetail(course, locale);
}

/** FEAT-14: the user may read the course (their own or a shared bank course). */
async function assertCourseReadable(userId: string, courseId: string): Promise<void> {
  const readable = await db.course.count({ where: { AND: [{ id: courseId }, readableCourse(userId)] } });
  if (readable === 0) throw new NotFoundError();
}

async function assertCourseOwner(userId: string, courseId: string): Promise<void> {
  const owned = await db.course.count({ where: { id: courseId, userId } });
  if (owned === 0) throw new NotFoundError();
}

export async function createCourse(userId: string, values: CourseValues): Promise<{ id: string }> {
  return db.course.create({ data: { ...values, userId }, select: { id: true } });
}

export async function updateCourse(userId: string, courseId: string, values: CourseValues): Promise<void> {
  await assertCourseOwner(userId, courseId);
  await db.course.update({ where: { id: courseId }, data: values });
}

/** Deletes the course; modules, completions (and later questions and exams) cascade in the database. */
export async function deleteCourse(userId: string, courseId: string): Promise<void> {
  await assertCourseOwner(userId, courseId);
  await db.course.delete({ where: { id: courseId } });
}

async function ownedModule(
  userId: string,
  moduleId: string,
): Promise<{ id: string; courseId: string; position: number }> {
  const courseModule = await db.module.findFirst({
    where: { id: moduleId, course: { userId } },
    select: { id: true, courseId: true, position: true },
  });
  if (!courseModule) throw new NotFoundError();
  return courseModule;
}

export async function createModule(userId: string, courseId: string, input: ModuleInput): Promise<{ id: string }> {
  await assertCourseOwner(userId, courseId);
  return db.$transaction(async (tx) => {
    const last = await tx.module.aggregate({ where: { courseId }, _max: { position: true } });
    const position = (last._max.position ?? 0) + 1;
    return tx.module.create({ data: { ...input, courseId, position }, select: { id: true } });
  });
}

export async function updateModule(
  userId: string,
  moduleId: string,
  input: ModuleInput,
): Promise<{ courseId: string }> {
  const courseModule = await ownedModule(userId, moduleId);
  await db.module.update({ where: { id: moduleId }, data: input });
  return { courseId: courseModule.courseId };
}

export async function deleteModule(userId: string, moduleId: string): Promise<{ courseId: string }> {
  const courseModule = await ownedModule(userId, moduleId);
  await db.module.delete({ where: { id: moduleId } });
  return { courseId: courseModule.courseId };
}

/** Swaps the module with its neighbour. Returns false when it is already first/last. */
export async function moveModule(userId: string, moduleId: string, direction: MoveDirection): Promise<boolean> {
  const courseModule = await ownedModule(userId, moduleId);
  return db.$transaction(async (tx) => {
    const neighbour = await tx.module.findFirst({
      where: {
        courseId: courseModule.courseId,
        position: direction === "up" ? { lt: courseModule.position } : { gt: courseModule.position },
      },
      orderBy: { position: direction === "up" ? "desc" : "asc" },
      select: { id: true, position: true },
    });
    if (!neighbour) return false;
    // Park the module at -1 first: (courseId, position) is unique, so a direct swap would collide.
    await tx.module.update({ where: { id: courseModule.id }, data: { position: -1 } });
    await tx.module.update({ where: { id: neighbour.id }, data: { position: courseModule.position } });
    await tx.module.update({ where: { id: courseModule.id }, data: { position: neighbour.position } });
    return true;
  });
}

export async function setModuleCompleted(
  userId: string,
  moduleId: string,
  completed: boolean,
): Promise<{ courseId: string }> {
  const courseModule = await db.module.findFirst({
    where: { id: moduleId, course: readableCourse(userId) },
    select: { courseId: true },
  });
  if (!courseModule) throw new NotFoundError();
  if (completed) {
    await db.moduleCompletion.upsert({
      where: { userId_moduleId: { userId, moduleId } },
      create: { userId, moduleId },
      update: {},
    });
  } else {
    await db.moduleCompletion.deleteMany({ where: { userId, moduleId } });
  }
  return { courseId: courseModule.courseId };
}

/**
 * One module of the owner's course. With `locale`, also its seeded lesson in that language
 * (English when that language is missing, null when the module has no lesson).
 */
export async function getModule(
  userId: string,
  courseId: string,
  moduleId: string,
  locale?: Locale,
): Promise<ModuleDetail> {
  const courseModule = await db.module.findFirst({
    where: { id: moduleId, courseId, course: readableCourse(userId) },
    select: {
      id: true,
      courseId: true,
      title: true,
      titleI18n: true,
      notes: true,
      position: true,
      course: { select: { title: true, titleI18n: true } },
      completions: { where: { userId }, select: { id: true } },
      lessons: locale ? { where: { locale: { in: [locale, "en"] } }, select: { locale: true, body: true } } : false,
    },
  });
  if (!courseModule) throw new NotFoundError();
  const lessons = courseModule.lessons ?? [];
  const lesson = (lessons.find((l) => l.locale === locale) ?? lessons.find((l) => l.locale === "en"))?.body ?? null;
  const [previous, next] = await Promise.all([
    db.module.findFirst({
      where: { courseId, position: { lt: courseModule.position } },
      orderBy: { position: "desc" },
      select: { id: true, title: true, titleI18n: true },
    }),
    db.module.findFirst({
      where: { courseId, position: { gt: courseModule.position } },
      orderBy: { position: "asc" },
      select: { id: true, title: true, titleI18n: true },
    }),
  ]);
  const shown = locale ?? "en";
  const link = (m: { id: string; title: string; titleI18n: unknown } | null) =>
    m ? { id: m.id, title: m.title, titleTr: titleTranslation(m.titleI18n, shown) } : null;
  return {
    id: courseModule.id,
    courseId: courseModule.courseId,
    courseTitle: courseModule.course.title,
    title: courseModule.title,
    titleTr: titleTranslation(courseModule.titleI18n, shown),
    notes: courseModule.notes,
    lesson,
    completed: courseModule.completions.length > 0,
    previous: link(previous),
    next: link(next),
  };
}

/** The course as a learning path: modules with lesson tick and practice accuracy, section tests, then mocks. */
export async function getLearningPath(userId: string, courseId: string, locale: string = "en"): Promise<LearningPath> {
  await assertCourseReadable(userId, courseId);
  const [modules, practice, exams] = await Promise.all([
    db.module.findMany({
      where: { courseId },
      orderBy: { position: "asc" },
      select: {
        id: true,
        title: true,
        titleI18n: true,
        part: true,
        completions: { where: { userId }, select: { id: true } },
      },
    }),
    db.practiceAttempt.findMany({
      where: { userId, question: { module: { courseId } } },
      select: { isCorrect: true, question: { select: { moduleId: true } } },
    }),
    db.mockExam.findMany({
      where: { AND: [{ courseId }, readableExam(userId), { archivedAt: null }] },
      orderBy: [{ createdAt: "asc" }, { title: "asc" }],
      select: {
        id: true,
        title: true,
        titleI18n: true,
        kind: true,
        passPercent: true,
        attempts: { where: { userId, submittedAt: { not: null } }, select: { score: true, total: true } },
        questions: { select: { question: { select: { moduleId: true } } } },
      },
    }),
  ]);
  const tally = new Map<string, { correct: number; total: number }>();
  for (const a of practice) {
    const row = tally.get(a.question.moduleId) ?? { correct: 0, total: 0 };
    tally.set(a.question.moduleId, { correct: row.correct + (a.isCorrect ? 1 : 0), total: row.total + 1 });
  }
  return buildLearningPath({
    modules: modules.map((m) => {
      const t = tally.get(m.id);
      return {
        id: m.id,
        title: m.title,
        titleTr: titleTranslation(m.titleI18n, locale),
        completed: m.completions.length > 0,
        accuracy: t ? percentOf(t.correct, t.total) : null,
        part: m.part,
      };
    }),
    // FA mock 1 … FA mock 10 in number order (titles compared with their numbers as numbers).
    exams: [...exams]
      .sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }))
      .map((e) => {
        const scored = e.attempts.filter((a) => a.score !== null);
        return {
          id: e.id,
          title: e.title,
          titleTr: titleTranslation(e.titleI18n, locale),
          kind: e.kind,
          bestPercent: scored.length > 0 ? Math.max(...scored.map((a) => percentOf(a.score ?? 0, a.total))) : null,
          passed: scored.some((a) => isPassed(a.score ?? 0, a.total, e.passPercent)),
          moduleIds: [...new Set(e.questions.map((q) => q.question.moduleId))],
        };
      }),
  });
}
