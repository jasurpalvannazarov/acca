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
  mockFileSchema,
  PAPERS,
  PRIVATE_SETS,
  privateMockTitleI18n,
  type PrivateSet,
  PART_TEST,
  partTestTitle,
  pickPartTestQuestions,
  pickSectionTestQuestions,
  pickTopicTestQuestions,
  TOPIC_TEST,
  topicPlanErrors,
  topicPlanSchema,
  topicsOf,
  topicTestTitle,
  SECTION_TEST,
  sectionTestTitle,
  toStoredParts,
  validateBank,
  type BankCase,
  type BankPart,
  type LessonFile,
  type MockFile,
  type Paper,
  type TopicPlan,
} from "@/features/question-bank/schema";

/** The seed attaches the bank to the admin account, so one must exist first. */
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
export function loadPaper(
  paper: Paper,
  root: string = process.cwd(),
  folder: string = PAPERS[paper].folder,
): MockFile[] {
  const dir = join(root, "prisma", "data", folder);
  const files = readdirSync(dir)
    .filter((name) => /^mock-\d{2}\.json$/.test(name))
    .sort()
    .map((name) => ({
      name: `${folder}/${name}`,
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

type CourseLayout = {
  courseId: string;
  /** Module id by area letter, or by topic id when the paper has a topic plan (FEAT-12). */
  moduleIds: Map<string, string>;
  /** The lessons each module shows, in order: its own topic lesson, else its area lessons (e.g. ["A", "B"]). */
  lessonTargets: Map<string, { topic: string | null; areas: string }>;
};

type CourseIdentity = { title: string; titleI18n: Record<string, string>; shared: boolean };

async function ensureCourse(
  userId: string,
  paper: Paper,
  topics: TopicPlan | null,
  identity: CourseIdentity = { title: PAPERS[paper].courseTitle, titleI18n: TITLE_I18N.course[paper], shared: true },
): Promise<CourseLayout> {
  const { areas } = PAPERS[paper];
  const courseTitle = identity.title;
  const course =
    (await db.course.findFirst({ where: { userId, title: courseTitle }, select: { id: true } })) ??
    (await db.course.create({ data: { userId, title: courseTitle }, select: { id: true } }));
  // FEAT-14: the bank course is shared with every student (read-only for them); FEAT-15: a private set's is not.
  await db.course.update({
    where: { id: course.id },
    data: { titleI18n: identity.titleI18n, shared: identity.shared },
  });
  const existing = await db.module.findMany({
    where: { courseId: course.id },
    select: { id: true, title: true, position: true },
  });
  const moduleIds = new Map<string, string>();
  let last = existing.reduce((max, m) => Math.max(max, m.position), 0);
  if (topics) {
    const lessonTargets: CourseLayout["lessonTargets"] = new Map();
    for (const topic of topicsOf(topics)) {
      const found = existing.find((m) => m.title === topic.title);
      const data = { titleI18n: topic.titleI18n, part: topic.part };
      let id = found?.id;
      if (id) await db.module.update({ where: { id }, data });
      else {
        last += 1;
        id = (
          await db.module.create({
            data: { courseId: course.id, title: topic.title, position: last, ...data },
            select: { id: true },
          })
        ).id;
      }
      moduleIds.set(topic.id, id);
      lessonTargets.set(id, { topic: topic.id, areas: topic.lesson });
    }
    return { courseId: course.id, moduleIds, lessonTargets };
  }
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
  return {
    courseId: course.id,
    moduleIds,
    lessonTargets: new Map([...moduleIds].map(([area, id]) => [id, { topic: null, areas: area }])),
  };
}

/**
 * FEAT-12: once the questions are in their topics, the old area modules (A–H) are removed — unless the owner added
 * questions or cases of their own to one, which then stays after the topics — and positions follow the schedule.
 */
async function finishTopicLayout(paper: Paper, layout: CourseLayout): Promise<void> {
  const areaTitles = Object.values(PAPERS[paper].areas) as string[];
  const modules = await db.module.findMany({
    where: { courseId: layout.courseId },
    orderBy: { position: "asc" },
    select: { id: true, title: true, _count: { select: { questions: true, cases: true } } },
  });
  const removable = modules.filter(
    (m) => areaTitles.includes(m.title) && m._count.questions === 0 && m._count.cases === 0,
  );
  if (removable.length > 0) await db.module.deleteMany({ where: { id: { in: removable.map((m) => m.id) } } });
  const topicIds = [...layout.moduleIds.values()];
  const rest = modules.filter((m) => !topicIds.includes(m.id) && !removable.includes(m)).map((m) => m.id);
  const order = [...topicIds, ...rest];
  // Two steps, so the unique (course, position) never clashes while renumbering.
  await runInBatches([
    ...order.map((id, i) => db.module.update({ where: { id }, data: { position: 10_000 + i } })),
    ...order.map((id, i) => db.module.update({ where: { id }, data: { position: i + 1 } })),
  ]);
}

type PlannedQuestion = { part: BankPart; moduleId: string; caseExternalId: string | null; position: number };
type PlannedCase = { bankCase: BankCase; moduleId: string; position: number };

/** Lays every question and case of the paper out in its area's module, in file order (stable positions). */
function plan(
  mocks: MockFile[],
  moduleIds: Map<string, string>,
  keyOf: (id: string, area: string) => string = (_id, area) => area,
): { questions: PlannedQuestion[]; cases: PlannedCase[] } {
  const counters = new Map<string, { questions: number; cases: number }>();
  const next = (moduleId: string, key: "questions" | "cases"): number => {
    const counter = counters.get(moduleId) ?? { questions: 0, cases: 0 };
    counter[key] += 1;
    counters.set(moduleId, counter);
    return counter[key];
  };
  const moduleOf = (id: string, area: string): string => moduleIds.get(keyOf(id, area)) ?? "";
  const questions: PlannedQuestion[] = [];
  const cases: PlannedCase[] = [];
  for (const mock of mocks) {
    for (const q of mock.sectionA) {
      const moduleId = moduleOf(q.id, q.area);
      questions.push({ part: q, moduleId, caseExternalId: null, position: next(moduleId, "questions") });
    }
    for (const bankCase of [...mock.sectionB, ...(mock.sectionC ?? [])]) {
      const moduleId = moduleOf(bankCase.id, bankCase.area);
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
      // FEAT-13: a statement part keeps its pro forma (titles, lines with answers and marks).
      ...(part.type === "proforma" ? { proforma: part.statements } : {}),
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
  titleI18nOf: (title: string) => Record<string, string> = (title) => examTitleI18n(paper, "MOCK", mockNumber(title)),
): Promise<number> {
  let locked = 0;
  for (const mock of mocks) {
    const data = {
      userId,
      courseId,
      title: mock.title,
      titleI18n: titleI18nOf(mock.title),
      durationMinutes: mock.durationMinutes,
      passPercent: mock.passPercent,
    };
    const slots = [
      ...mock.sectionA.map((q) => ({ externalId: q.id, section: "A" as const })),
      ...mock.sectionB.flatMap((c) => c.parts.map((p) => ({ externalId: p.id, section: "B" as const }))),
      ...(mock.sectionC ?? []).flatMap((c) => c.parts.map((p) => ({ externalId: p.id, section: "C" as const }))),
    ];
    const wanted = slots.map((slot) => questionIds.get(slot.externalId) ?? "");
    const existing = await db.mockExam.findUnique({
      where: { externalId: mock.id },
      select: {
        id: true,
        title: true,
        _count: { select: { attempts: true } },
        questions: { orderBy: { position: "asc" }, select: { questionId: true } },
      },
    });
    if (existing && existing._count.attempts > 0) {
      if (existing.questions.map((q) => q.questionId).join() === wanted.join()) {
        // Same questions: details may change, the question set stays.
        await db.mockExam.update({ where: { id: existing.id }, data });
        locked += 1;
        continue;
      }
      // The bank changed (e.g. Section B rewritten). BUG-14-a (developer, 2026-12-15): the old exam is archived —
      // hidden from every list, its externalId freed for the fresh exam seeded below — so the students' attempts
      // and results stay. (No "-V" in the id: removeOldVersions must not pick it up.)
      await db.mockExam.update({
        where: { id: existing.id },
        data: { archivedAt: new Date(), externalId: `${mock.id}#archived-${Date.now()}` },
      });
    }
    const exam = await db.mockExam.upsert({
      where: { externalId: mock.id },
      create: { ...data, externalId: mock.id },
      update: data,
      select: { id: true },
    });
    await db.$transaction(
      [
        db.mockExamQuestion.deleteMany({ where: { mockExamId: exam.id } }),
        db.mockExamQuestion.createMany({
          data: slots.map((slot, index) => ({
            mockExamId: exam.id,
            questionId: wanted[index] ?? "",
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

/** FEAT-13: removes the "(old version)" copies an earlier seed kept (externalId "<mock id>-V<timestamp>"). */
async function removeOldVersions(paper: Paper): Promise<void> {
  await db.mockExam.deleteMany({ where: { externalId: { startsWith: `${paper}-M`, contains: "-V" } } });
}

/**
 * FEAT-13: seeded questions of the course that are no longer in the bank (e.g. replaced Section B parts) are removed,
 * unless an exam still uses them (an archived mock kept with its results, BUG-14-a).
 */
async function removeRetiredQuestions(courseId: string, bankIds: Set<string>): Promise<void> {
  const seeded = await db.question.findMany({
    where: { module: { courseId }, externalId: { not: null } },
    select: { id: true, externalId: true, _count: { select: { examLinks: true } } },
  });
  const retired = seeded.filter((q) => !bankIds.has(q.externalId ?? "") && q._count.examLinks === 0).map((q) => q.id);
  if (retired.length > 0) await db.question.deleteMany({ where: { id: { in: retired } } });
}

/**
 * FEAT-12: reads prisma/data/<paper>/topics.json and topic-questions.json (extra questions for thin topics). A paper
 * without topics.json keeps its area modules.
 */
export function loadTopics(paper: Paper, mocks: MockFile[], root: string = process.cwd()): PaperTopics | null {
  const dir = join(root, "prisma", "data", PAPERS[paper].folder);
  if (!existsSync(join(dir, "topics.json"))) return null;
  const errors: string[] = [];
  const read = (name: string): unknown => JSON.parse(readFileSync(join(dir, name), "utf8"));
  const planResult = topicPlanSchema.safeParse(read("topics.json"));
  const extrasPath = join(dir, "topic-questions.json");
  const extrasResult = existsSync(extrasPath) ? mockFileSchema.safeParse(read("topic-questions.json")) : null;
  if (!planResult.success)
    errors.push(...planResult.error.issues.map((i) => `topics.json: ${i.path.join(".")}: ${i.message}`));
  if (extrasResult && !extrasResult.success)
    errors.push(...extrasResult.error.issues.map((i) => `topic-questions.json: ${i.path.join(".")}: ${i.message}`));
  const extras = extrasResult?.success ? [extrasResult.data] : [];
  if (planResult.success) errors.push(...topicPlanErrors(planResult.data, [...mocks, ...extras]));
  if (errors.length > 0 || !planResult.success) throw new BankInvalidError(errors);
  return { plan: planResult.data, extras };
}

/** Reads and validates the paper's lessons (prisma/data/<paper>/lessons/<area>.<locale>.md). */
export function loadLessons(paper: Paper, root: string = process.cwd()): LessonFile[] {
  const dir = join(root, "prisma", "data", PAPERS[paper].folder, "lessons");
  const read = (folder: string, pattern: RegExp): LessonFile[] =>
    existsSync(folder)
      ? readdirSync(folder).flatMap((name): LessonFile[] => {
          const match = pattern.exec(name);
          const locale = LESSON_LOCALES.find((l) => l === match?.[2]);
          if (!match?.[1] || !locale) return [];
          return [{ area: match[1], locale, body: readFileSync(join(folder, name), "utf8") }];
        })
      : [];
  // Area lessons (A.en.md) and, FEAT-12, topic lessons (topics/FA-CH04.en.md) that replace them in their topic.
  const lessons = [
    ...read(dir, /^([A-Z])\.(uz|ru|en)\.md$/),
    ...read(join(dir, "topics"), /^([A-Z]{2}-CH\d{2})\.(uz|ru|en)\.md$/),
  ];
  const errors = lessonErrors(paper, lessons);
  if (errors.length > 0) throw new BankInvalidError(errors);
  return lessons;
}

async function upsertLessons(lessons: LessonFile[], targets: CourseLayout["lessonTargets"]): Promise<void> {
  const operations = [...targets].flatMap(([moduleId, { topic, areas }]) =>
    LESSON_LOCALES.flatMap((locale) => {
      const find = (key: string): string | undefined =>
        lessons.find((l) => l.area === key && l.locale === locale)?.body.trim();
      const own = topic ? find(topic) : undefined;
      const parts = own ? [own] : [...areas].flatMap((area) => find(area) ?? []);
      if (parts.length === 0) return [];
      const body = parts.join("\n\n");
      return [
        db.moduleLesson.upsert({
          where: { moduleId_locale: { moduleId, locale } },
          create: { moduleId, locale, body },
          update: { body },
        }),
      ];
    }),
  );
  await runInBatches(operations);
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

type ExamSlot = { questionId: string; section: "A" | "B" };
type SeededExam = {
  externalId: string;
  title: string;
  titleI18n: Record<ContentLocale, string>;
  kind: "TOPIC_TEST" | "SECTION_TEST";
  durationMinutes: number;
  passPercent: number;
  slots: ExamSlot[];
};

/** Upserts one seeded test by `externalId`; a test that already has attempts keeps its question set. */
async function upsertExam(userId: string, courseId: string, exam: SeededExam): Promise<void> {
  const { externalId, slots, ...fields } = exam;
  const data = { userId, courseId, ...fields };
  const stored = await db.mockExam.upsert({
    where: { externalId },
    create: { ...data, externalId },
    update: data,
    select: { id: true, _count: { select: { attempts: true } } },
  });
  if (stored._count.attempts > 0) return;
  await db.$transaction(
    [
      db.mockExamQuestion.deleteMany({ where: { mockExamId: stored.id } }),
      db.mockExamQuestion.createMany({
        data: slots.map((slot, i) => ({ mockExamId: stored.id, ...slot, position: i + 1 })),
      }),
    ],
    TRANSACTION_OPTIONS,
  );
}

/**
 * FEAT-12: a topic test after every topic and a part test after every part. The old area section tests are removed,
 * or kept as mocks when they already have attempts (past results stay).
 */
async function upsertTopicAndPartTests(
  userId: string,
  courseId: string,
  paper: Paper,
  topics: TopicPlan,
  bank: MockFile[],
  questionIds: Map<string, string>,
): Promise<number> {
  const slotsOf = (ids: string[], section: "A" | "B"): ExamSlot[] =>
    ids.flatMap((id) => {
      const questionId = questionIds.get(id);
      return questionId ? [{ questionId, section }] : [];
    });
  const exams: SeededExam[] = [
    ...topicsOf(topics).map(
      (topic): SeededExam => ({
        externalId: `${topic.id}-TEST`,
        ...topicTestTitle(topic),
        kind: "TOPIC_TEST",
        durationMinutes: TOPIC_TEST.durationMinutes,
        passPercent: TOPIC_TEST.passPercent,
        slots: slotsOf(pickTopicTestQuestions(topics, bank, topic.id), "A"),
      }),
    ),
    ...topics.parts.map((part): SeededExam => {
      const picked = pickPartTestQuestions(topics, bank, part.number);
      return {
        externalId: `${paper}-P${part.number}-TEST`,
        ...partTestTitle(paper, part.number),
        kind: "SECTION_TEST",
        durationMinutes: PART_TEST.durationMinutes,
        passPercent: PART_TEST.passPercent,
        slots: [...slotsOf(picked.sectionA, "A"), ...slotsOf(picked.caseParts, "B")],
      };
    }),
  ];
  for (const exam of exams) await upsertExam(userId, courseId, exam);
  const legacy = await db.mockExam.findMany({
    where: { externalId: { in: PAPERS[paper].sectionTests.map((t) => t.id) } },
    select: { id: true, _count: { select: { attempts: true } } },
  });
  for (const exam of legacy) {
    if (exam._count.attempts > 0) await db.mockExam.update({ where: { id: exam.id }, data: { kind: "MOCK" } });
    else await db.mockExam.delete({ where: { id: exam.id } });
  }
  return exams.length;
}

export type PaperTranslations = Map<string, Partial<Record<ContentLocale, MockTranslation>>>;

/** Reads and validates prisma/data/<paper>/i18n/<ru|uz>/mock-NN.json; a missing file means "not translated yet". */
export function loadTranslations(
  paper: Paper,
  mocks: MockFile[],
  root: string = process.cwd(),
  folder: string = PAPERS[paper].folder,
): PaperTranslations {
  const result: PaperTranslations = new Map();
  const errors: string[] = [];
  for (const mock of mocks) {
    const file = `mock-${mock.id.slice(-2)}.json`;
    const entry: Partial<Record<ContentLocale, MockTranslation>> = {};
    for (const locale of CONTENT_LOCALES) {
      const path = join(root, "prisma", "data", folder, "i18n", locale, file);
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
          ...(q.type === "proforma" && tq.statements ? { proforma: tq.statements } : {}),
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

/** FEAT-12 data of a paper: its topic plan and extra topic questions, or null when the paper keeps its areas. */
export type PaperTopics = { plan: TopicPlan; extras: MockFile[] };

export async function seedPaper(
  userId: string,
  paper: Paper,
  mocks: MockFile[],
  lessons: LessonFile[] = [],
  translations: PaperTranslations = new Map(),
  topics: PaperTopics | null = null,
): Promise<SeedSummary> {
  const bank = [...mocks, ...(topics?.extras ?? [])];
  const course = await ensureCourse(userId, paper, topics?.plan ?? null);
  const { courseId, moduleIds } = course;
  await upsertLessons(lessons, course.lessonTargets);
  const assign = topics?.plan.assign;
  const layout = plan(bank, moduleIds, assign ? (id) => assign[id] ?? "" : undefined);
  const caseIds = await upsertCases(layout.cases);
  const questionIds = await upsertQuestions(layout.questions, caseIds);
  if (topics) await finishTopicLayout(paper, course);
  await removeOldVersions(paper);
  const lockedMocks = await upsertMocks(userId, courseId, paper, mocks, questionIds);
  const sectionTests = topics
    ? await upsertTopicAndPartTests(userId, courseId, paper, topics.plan, bank, questionIds)
    : await upsertSectionTests(userId, courseId, paper, mocks, questionIds);
  await removeRetiredQuestions(courseId, new Set(layout.questions.map((q) => q.part.id)));
  const translatedMocks = await upsertTranslations(bank, translations, questionIds, caseIds);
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

/** Validates both papers first (nothing is written if any file is invalid), then seeds them for the admin account. */
export async function seedQuestionBank(root?: string): Promise<SeedSummary[]> {
  const banks = (Object.keys(PAPERS) as Paper[])
    .map((paper) => ({
      paper,
      mocks: loadPaper(paper, root),
      lessons: loadLessons(paper, root),
    }))
    .map((bank) => ({ ...bank, topics: loadTopics(bank.paper, bank.mocks, root) }))
    .map((bank) => ({
      ...bank,
      translations: loadTranslations(bank.paper, [...bank.mocks, ...(bank.topics?.extras ?? [])], root),
    }));
  // FEAT-14: the bank belongs to the admin (the first account) and is shared with the students.
  const owner = await db.user.findFirst({ orderBy: [{ role: "asc" }, { createdAt: "asc" }], select: { id: true } });
  if (!owner) throw new NoAccountError();
  const summaries: SeedSummary[] = [];
  for (const { paper, mocks, lessons, translations, topics } of banks) {
    summaries.push(await seedPaper(owner.id, paper, mocks, lessons, translations, topics));
  }
  for (const set of Object.keys(PRIVATE_SETS) as PrivateSet[]) {
    const summary = await seedPrivateSet(owner.id, set, root);
    if (summary) summaries.push(summary);
  }
  return summaries;
}

/**
 * FEAT-15: a private set of extra mocks (e.g. prisma/data/fa-new): validated with its paper's exam format, seeded into
 * the admin's own course that is never shared, questions laid out by syllabus area. No folder or no files → skipped.
 */
export async function seedPrivateSet(
  userId: string,
  set: PrivateSet,
  root: string = process.cwd(),
): Promise<SeedSummary | null> {
  const { paper, folder, idPrefix, courseTitle, courseTitleI18n } = PRIVATE_SETS[set];
  const dir = join(root, "prisma", "data", folder);
  if (!existsSync(dir) || !readdirSync(dir).some((name) => /^mock-\d{2}\.json$/.test(name))) return null;
  const mocks = loadPaper(paper, root, folder);
  const foreign = mocks.filter((m) => !m.id.startsWith(idPrefix)).map((m) => m.id);
  if (foreign.length > 0)
    throw new BankInvalidError(foreign.map((id) => `${folder}: mock id ${id} must start with ${idPrefix}`));
  const translations = loadTranslations(paper, mocks, root, folder);
  const course = await ensureCourse(userId, paper, null, {
    title: courseTitle,
    titleI18n: courseTitleI18n,
    shared: false,
  });
  const layout = plan(mocks, course.moduleIds);
  const caseIds = await upsertCases(layout.cases);
  const questionIds = await upsertQuestions(layout.questions, caseIds);
  const lockedMocks = await upsertMocks(userId, course.courseId, paper, mocks, questionIds, (title) =>
    privateMockTitleI18n(mockNumber(title)),
  );
  await removeRetiredQuestions(course.courseId, new Set(layout.questions.map((q) => q.part.id)));
  const translatedMocks = await upsertTranslations(mocks, translations, questionIds, caseIds);
  return {
    paper,
    course: courseTitle,
    questions: layout.questions.length,
    cases: layout.cases.length,
    mocks: mocks.length,
    lockedMocks,
    sectionTests: 0,
    translatedMocks,
  };
}
