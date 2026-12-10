import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import {
  CONTENT_LOCALES,
  examTitleI18n,
  LESSON_LOCALES,
  mockTranslationSchema,
  TITLE_I18N,
  translationErrors,
  type ContentLocale,
  type MockTranslation,
  lessonErrors,
  PAPERS,
  pickSectionTestQuestions,
  SECTION_TEST,
  sectionTestTitle,
  toStoredParts,
  validateBank,
  type BankCase,
  type BankPart,
  type LessonFile,
  type MockFile,
  type Paper,
} from "@/features/question-bank/schema";

/** The seed attaches the bank to the single account, so one must exist first. */
export class NoAccountError extends Error {
  constructor() {
    super("No account exists yet. Sign up in the app first, then run the seed again.");
    this.name = "NoAccountError";
  }
}

/** A data file breaks the rules; nothing is written. */
export class BankInvalidError extends Error {
  constructor(public readonly problems: string[]) {
    super(`The question bank has ${problems.length} problem(s):\n${problems.join("\n")}`);
    this.name = "BankInvalidError";
  }
}

export type SeedSummary = {
  paper: Paper;
  course: string;
  questions: number;
  cases: number;
  mocks: number;
  lockedMocks: number;
  sectionTests: number;
  /** FEAT-11: mock × language translations loaded. */
  translatedMocks: number;
};

const BATCH = 100;
// A remote database (Neon on Vercel) needs far longer than Prisma's 5 s default for a batch of upserts.
const TRANSACTION_OPTIONS = { timeout: 120_000, maxWait: 20_000 } as const;

/** Reads and validates every mock file of a paper (prisma/data/<paper>/mock-NN.json). */
export function loadPaper(paper: Paper, root: string = process.cwd()): MockFile[] {
  const dir = join(root, "prisma", "data", PAPERS[paper].folder);
  const files = readdirSync(dir)
    .filter((name) => /^mock-\d{2}\.json$/.test(name))
    .sort()
    .map((name) => ({
      name: `${paper.toLowerCase()}/${name}`,
      content: JSON.parse(readFileSync(join(dir, name), "utf8")) as unknown,
    }));
  const { mocks, errors } = validateBank(paper, files);
  if (errors.length > 0) throw new BankInvalidError(errors);
  return mocks;
}

async function runInBatches(operations: Prisma.PrismaPromise<unknown>[]): Promise<void> {
  for (let i = 0; i < operations.length; i += BATCH)
    await db.$transaction(operations.slice(i, i + BATCH), TRANSACTION_OPTIONS);
}

async function ensureCourse(
  userId: string,
  paper: Paper,
): Promise<{ courseId: string; moduleIds: Map<string, string> }> {
  const { courseTitle, areas } = PAPERS[paper];
  const course =
    (await db.course.findFirst({ where: { userId, title: courseTitle }, select: { id: true } })) ??
    (await db.course.create({ data: { userId, title: courseTitle }, select: { id: true } }));
  await db.course.update({ where: { id: course.id }, data: { titleI18n: TITLE_I18N.course[paper] } });
  const existing = await db.module.findMany({
    where: { courseId: course.id },
    select: { id: true, title: true, position: true },
  });
  const moduleIds = new Map<string, string>();
  let last = existing.reduce((max, m) => Math.max(max, m.position), 0);
  for (const [area, title] of Object.entries(areas)) {
    const found = existing.find((m) => m.title === title);
    const titleI18n = TITLE_I18N.areas[paper][area as keyof (typeof TITLE_I18N.areas)[typeof paper]];
    if (found) {
      moduleIds.set(area, found.id);
      await db.module.update({ where: { id: found.id }, data: { titleI18n } });
      continue;
    }
    last += 1;
    const created = await db.module.create({
      data: { courseId: course.id, title, position: last, titleI18n },
      select: { id: true },
    });
    moduleIds.set(area, created.id);
  }
  return { courseId: course.id, moduleIds };
}

type PlannedQuestion = { part: BankPart; moduleId: string; caseExternalId: string | null; position: number };
type PlannedCase = { bankCase: BankCase; moduleId: string; position: number };

/** Lays every question and case of the paper out in its area's module, in file order (stable positions). */
function plan(
  mocks: MockFile[],
  moduleIds: Map<string, string>,
): { questions: PlannedQuestion[]; cases: PlannedCase[] } {
  const counters = new Map<string, { questions: number; cases: number }>();
  const next = (moduleId: string, key: "questions" | "cases"): number => {
    const counter = counters.get(moduleId) ?? { questions: 0, cases: 0 };
    counter[key] += 1;
    counters.set(moduleId, counter);
    return counter[key];
  };
  const moduleOf = (area: string): string => moduleIds.get(area) ?? "";
  const questions: PlannedQuestion[] = [];
  const cases: PlannedCase[] = [];
  for (const mock of mocks) {
    for (const q of mock.sectionA) {
      const moduleId = moduleOf(q.area);
      questions.push({ part: q, moduleId, caseExternalId: null, position: next(moduleId, "questions") });
    }
    for (const bankCase of [...mock.sectionB, ...(mock.sectionC ?? [])]) {
      const moduleId = moduleOf(bankCase.area);
      cases.push({ bankCase, moduleId, position: next(moduleId, "cases") });
      for (const part of bankCase.parts) {
        questions.push({ part, moduleId, caseExternalId: bankCase.id, position: next(moduleId, "questions") });
      }
    }
  }
  return { questions, cases };
}

async function upsertCases(cases: PlannedCase[]): Promise<Map<string, string>> {
  await runInBatches(
    cases.map(({ bankCase, moduleId, position }) => {
      const data = { moduleId, title: bankCase.title, scenario: bankCase.scenario, position };
      return db.questionCase.upsert({
        where: { externalId: bankCase.id },
        create: { ...data, externalId: bankCase.id },
        update: data,
      });
    }),
  );
  const stored = await db.questionCase.findMany({
    where: { externalId: { in: cases.map((c) => c.bankCase.id) } },
    select: { id: true, externalId: true },
  });
  return new Map(stored.map((c) => [c.externalId ?? "", c.id]));
}

/** Creates new questions and updates existing ones in place (options matched by position, so their ids survive). */
async function upsertQuestions(
  questions: PlannedQuestion[],
  caseIds: Map<string, string>,
): Promise<Map<string, string>> {
  const externalIds = questions.map((q) => q.part.id);
  const existing = new Map(
    (
      await db.question.findMany({ where: { externalId: { in: externalIds } }, select: { id: true, externalId: true } })
    ).map((q) => [q.externalId ?? "", q.id]),
  );
  const operations = questions.flatMap(({ part, moduleId, caseExternalId, position }) => {
    const stored = toStoredParts(part);
    const data = {
      moduleId,
      caseId: caseExternalId ? (caseIds.get(caseExternalId) ?? null) : null,
      type: stored.type,
      prompt: part.prompt,
      marks: part.marks,
      numberAnswer: stored.numberAnswer,
      ...(stored.commonMistakes ? { commonMistakes: stored.commonMistakes } : {}),
      explanation: part.type === "written" ? null : part.explanation,
      modelAnswer: part.type === "written" ? part.modelAnswer : null,
      ...(part.type === "written" ? { markingGuide: part.markingGuide } : {}),
      position,
    };
    const id = existing.get(part.id);
    if (!id)
      return [db.question.create({ data: { ...data, externalId: part.id, options: { create: stored.options } } })];
    return [
      db.question.update({ where: { id }, data }),
      ...stored.options.map((option) =>
        db.questionOption.upsert({
          where: { questionId_position: { questionId: id, position: option.position } },
          create: { ...option, questionId: id },
          update: { text: option.text, isCorrect: option.isCorrect, note: option.note },
        }),
      ),
      db.questionOption.deleteMany({ where: { questionId: id, position: { gt: stored.options.length } } }),
    ];
  });
  await runInBatches(operations);
  const stored = await db.question.findMany({
    where: { externalId: { in: externalIds } },
    select: { id: true, externalId: true },
  });
  return new Map(stored.map((q) => [q.externalId ?? "", q.id]));
}

/** "FA mock 7" → 7 (the number the translated title carries). */
const mockNumber = (title: string): number => Number(/(\d+)\s*$/.exec(title)?.[1] ?? 0);

/** Upserts the mock exams; an exam that already has attempts keeps its question set (past results stay stable). */
async function upsertMocks(
  userId: string,
  courseId: string,
  paper: Paper,
  mocks: MockFile[],
  questionIds: Map<string, string>,
): Promise<number> {
  let locked = 0;
  for (const mock of mocks) {
    const data = {
      userId,
      courseId,
      title: mock.title,
      titleI18n: examTitleI18n(paper, "MOCK", mockNumber(mock.title)),
      durationMinutes: mock.durationMinutes,
      passPercent: mock.passPercent,
    };
    const exam = await db.mockExam.upsert({
      where: { externalId: mock.id },
      create: { ...data, externalId: mock.id },
      update: data,
      select: { id: true, _count: { select: { attempts: true } } },
    });
    if (exam._count.attempts > 0) {
      locked += 1;
      continue;
    }
    const slots = [
      ...mock.sectionA.map((q) => ({ externalId: q.id, section: "A" as const })),
      ...mock.sectionB.flatMap((c) => c.parts.map((p) => ({ externalId: p.id, section: "B" as const }))),
      ...(mock.sectionC ?? []).flatMap((c) => c.parts.map((p) => ({ externalId: p.id, section: "C" as const }))),
    ];
    await db.$transaction(
      [
        db.mockExamQuestion.deleteMany({ where: { mockExamId: exam.id } }),
        db.mockExamQuestion.createMany({
          data: slots.map((slot, index) => ({
            mockExamId: exam.id,
            questionId: questionIds.get(slot.externalId) ?? "",
            section: slot.section,
            position: index + 1,
          })),
        }),
      ],
      TRANSACTION_OPTIONS,
    );
  }
  return locked;
}

/** Reads and validates the paper's lessons (prisma/data/<paper>/lessons/<area>.<locale>.md). */
export function loadLessons(paper: Paper, root: string = process.cwd()): LessonFile[] {
  const dir = join(root, "prisma", "data", PAPERS[paper].folder, "lessons");
  const lessons = readdirSync(dir).flatMap((name): LessonFile[] => {
    const match = /^([A-Z])\.(uz|ru|en)\.md$/.exec(name);
    const locale = LESSON_LOCALES.find((l) => l === match?.[2]);
    if (!match?.[1] || !locale) return [];
    return [{ area: match[1], locale, body: readFileSync(join(dir, name), "utf8") }];
  });
  const errors = lessonErrors(paper, lessons);
  if (errors.length > 0) throw new BankInvalidError(errors);
  return lessons;
}

async function upsertLessons(lessons: LessonFile[], moduleIds: Map<string, string>): Promise<void> {
  await runInBatches(
    lessons.flatMap(({ area, locale, body }) => {
      const moduleId = moduleIds.get(area);
      if (!moduleId) return [];
      return [
        db.moduleLesson.upsert({
          where: { moduleId_locale: { moduleId, locale } },
          create: { moduleId, locale, body },
          update: { body },
        }),
      ];
    }),
  );
}

/** Upserts the paper's section tests (FEAT-09); a test with attempts keeps its question set. */
async function upsertSectionTests(
  userId: string,
  courseId: string,
  paper: Paper,
  mocks: MockFile[],
  questionIds: Map<string, string>,
): Promise<number> {
  let count = 0;
  for (const [index, test] of PAPERS[paper].sectionTests.entries()) {
    const ids = pickSectionTestQuestions(mocks, test.areas).flatMap((id) => {
      const questionId = questionIds.get(id);
      return questionId ? [questionId] : [];
    });
    const data = {
      userId,
      courseId,
      title: sectionTestTitle(paper, index, test.areas),
      titleI18n: examTitleI18n(
        paper,
        "SECTION_TEST",
        index + 1,
        `${test.areas[0]}–${test.areas[test.areas.length - 1]}`,
      ),
      durationMinutes: SECTION_TEST.durationMinutes,
      passPercent: SECTION_TEST.passPercent,
      kind: "SECTION_TEST" as const,
    };
    const exam = await db.mockExam.upsert({
      where: { externalId: test.id },
      create: { ...data, externalId: test.id },
      update: data,
      select: { id: true, _count: { select: { attempts: true } } },
    });
    count += 1;
    if (exam._count.attempts > 0) continue;
    await db.$transaction(
      [
        db.mockExamQuestion.deleteMany({ where: { mockExamId: exam.id } }),
        db.mockExamQuestion.createMany({
          data: ids.map((questionId, i) => ({
            mockExamId: exam.id,
            questionId,
            section: "A" as const,
            position: i + 1,
          })),
        }),
      ],
      TRANSACTION_OPTIONS,
    );
  }
  return count;
}

export type PaperTranslations = Map<string, Partial<Record<ContentLocale, MockTranslation>>>;

/** Reads and validates prisma/data/<paper>/i18n/<ru|uz>/mock-NN.json; a missing file means "not translated yet". */
export function loadTranslations(paper: Paper, mocks: MockFile[], root: string = process.cwd()): PaperTranslations {
  const result: PaperTranslations = new Map();
  const errors: string[] = [];
  for (const mock of mocks) {
    const file = `mock-${mock.id.slice(-2)}.json`;
    const entry: Partial<Record<ContentLocale, MockTranslation>> = {};
    for (const locale of CONTENT_LOCALES) {
      const path = join(root, "prisma", "data", PAPERS[paper].folder, "i18n", locale, file);
      if (!existsSync(path)) continue;
      const raw: unknown = JSON.parse(readFileSync(path, "utf8"));
      const problems = translationErrors(mock, raw, locale);
      if (problems.length > 0) errors.push(...problems);
      else entry[locale] = mockTranslationSchema.parse(raw);
    }
    result.set(mock.id, entry);
  }
  if (errors.length > 0) throw new BankInvalidError(errors);
  return result;
}

/** Upserts question, option and case translations for the mocks that have them (FEAT-11). */
async function upsertTranslations(
  mocks: MockFile[],
  translations: PaperTranslations,
  questionIds: Map<string, string>,
  caseIds: Map<string, string>,
): Promise<number> {
  const options = await db.questionOption.findMany({
    where: { questionId: { in: [...questionIds.values()] } },
    select: { id: true, questionId: true, position: true },
  });
  const optionId = new Map(options.map((o) => [`${o.questionId}:${o.position}`, o.id]));
  const operations: Prisma.PrismaPromise<unknown>[] = [];
  let count = 0;
  for (const mock of mocks) {
    const byLocale = translations.get(mock.id) ?? {};
    for (const locale of CONTENT_LOCALES) {
      const t = byLocale[locale];
      if (!t) continue;
      count += 1;
      const parts = [...mock.sectionA, ...[...mock.sectionB, ...(mock.sectionC ?? [])].flatMap((c) => c.parts)];
      for (const q of parts) {
        const tq = t.questions[q.id];
        const questionId = questionIds.get(q.id);
        if (!tq || !questionId) continue;
        const data = {
          prompt: tq.prompt,
          explanation: tq.explanation ?? null,
          modelAnswer: tq.modelAnswer ?? null,
          ...(q.type === "written" && tq.markingGuide
            ? {
                markingGuide: q.markingGuide.map((g, i) => ({
                  point: tq.markingGuide?.[i] ?? g.point,
                  marks: g.marks,
                })),
              }
            : {}),
          ...(q.type === "number" && q.commonMistakes && tq.commonMistakes
            ? {
                commonMistakes: q.commonMistakes.map((m, i) => ({
                  answer: m.answer,
                  note: tq.commonMistakes?.[i] ?? m.note,
                })),
              }
            : {}),
        };
        operations.push(
          db.questionTranslation.upsert({
            where: { questionId_locale: { questionId, locale } },
            create: { questionId, locale, ...data },
            update: data,
          }),
        );
        // True/False keeps the English option text (the interface translates the labels); only the note is translated.
        const choices = q.type === "single" || q.type === "multi" || q.type === "truefalse" ? q.options : [];
        choices.forEach((english, i) => {
          const id = optionId.get(`${questionId}:${i + 1}`);
          const text = q.type === "truefalse" ? english : tq.options?.[i];
          if (!id || !text) return;
          const optionData = { text, note: tq.optionNotes?.[i] ?? null };
          operations.push(
            db.optionTranslation.upsert({
              where: { optionId_locale: { optionId: id, locale } },
              create: { optionId: id, locale, ...optionData },
              update: optionData,
            }),
          );
        });
      }
      for (const c of [...mock.sectionB, ...(mock.sectionC ?? [])]) {
        const tc = t.cases[c.id];
        const caseId = caseIds.get(c.id);
        if (!tc || !caseId) continue;
        operations.push(
          db.caseTranslation.upsert({
            where: { caseId_locale: { caseId, locale } },
            create: { caseId, locale, title: tc.title, scenario: tc.scenario },
            update: { title: tc.title, scenario: tc.scenario },
          }),
        );
      }
    }
  }
  await runInBatches(operations);
  return count;
}

export async function seedPaper(
  userId: string,
  paper: Paper,
  mocks: MockFile[],
  lessons: LessonFile[] = [],
  translations: PaperTranslations = new Map(),
): Promise<SeedSummary> {
  const { courseId, moduleIds } = await ensureCourse(userId, paper);
  await upsertLessons(lessons, moduleIds);
  const layout = plan(mocks, moduleIds);
  const caseIds = await upsertCases(layout.cases);
  const questionIds = await upsertQuestions(layout.questions, caseIds);
  const lockedMocks = await upsertMocks(userId, courseId, paper, mocks, questionIds);
  const sectionTests = await upsertSectionTests(userId, courseId, paper, mocks, questionIds);
  const translatedMocks = await upsertTranslations(mocks, translations, questionIds, caseIds);
  return {
    paper,
    course: PAPERS[paper].courseTitle,
    questions: layout.questions.length,
    cases: layout.cases.length,
    mocks: mocks.length,
    lockedMocks,
    sectionTests,
    translatedMocks,
  };
}

/** Validates both papers first (nothing is written if any file is invalid), then seeds them for the single account. */
export async function seedQuestionBank(root?: string): Promise<SeedSummary[]> {
  const banks = (Object.keys(PAPERS) as Paper[])
    .map((paper) => ({
      paper,
      mocks: loadPaper(paper, root),
      lessons: loadLessons(paper, root),
    }))
    .map((bank) => ({ ...bank, translations: loadTranslations(bank.paper, bank.mocks, root) }));
  const owner = await db.user.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } });
  if (!owner) throw new NoAccountError();
  const summaries: SeedSummary[] = [];
  for (const { paper, mocks, lessons, translations } of banks) {
    summaries.push(await seedPaper(owner.id, paper, mocks, lessons, translations));
  }
  return summaries;
}
