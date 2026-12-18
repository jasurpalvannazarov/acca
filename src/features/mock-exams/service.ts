import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { readableExam } from "@/lib/access";
import { db } from "@/lib/db";
import { PRIVATE_MOCK_PREFIX } from "@/lib/private-mocks";
import { markAnswer, parseNumberAnswer, type MarkableType } from "@/lib/marking";
import { inLocale, localizeQuestion, titleTranslation, translationOf } from "@/lib/content-locale";
import { bilingualMistakes } from "@/lib/mistakes";
import { lineCorrect, linesOf, markStatements, readStatements, readStatementTranslation } from "@/lib/statements";
import {
  orderExamQuestions,
  isPassed,
  percentOf,
  pickRandom,
  numberSlots,
  questionCountOf,
  readGuide,
  sectionScores,
  writtenPoints,
  type AttemptResult,
  type AttemptRow,
  type SlotNumber,
  type StatementResult,
  type StatementView,
  type AttemptSession,
  type ExamAnswerInput,
  type ExamQuestion,
  type MarkWrittenInput,
  type ResultQuestion,
  type BankCase,
  type CourseBank,
  type MockExamDetail,
  type MockExamInput,
  type MockExamSummary,
  type Section,
} from "@/features/mock-exams/schema";

/** A mock exam, attempt or question that does not exist or belongs to someone else (shown as 404). */
export class NotFoundError extends Error {
  constructor() {
    super("Not found");
    this.name = "NotFoundError";
  }
}

/** An answer sent after the attempt ended or was submitted: the server timer is final. */
export class AttemptClosedError extends Error {
  constructor() {
    super("The attempt is closed");
    this.name = "AttemptClosedError";
  }
}

const PROMPT_PREVIEW = 160;

async function ownedExam(
  userId: string,
  examId: string,
): Promise<{
  id: string;
  courseId: string;
  kind?: "MOCK" | "SECTION_TEST" | "TOPIC_TEST";
  externalId?: string | null;
}> {
  const exam = await db.mockExam.findFirst({
    where: { id: examId, userId },
    select: { id: true, courseId: true, kind: true, externalId: true },
  });
  if (!exam) throw new NotFoundError();
  return exam;
}

/** FEAT-14: the user may sit the exam — their own, or a bank exam of the shared course. */
async function readableExamById(userId: string, examId: string, { live = false } = {}): Promise<void> {
  const where = { AND: [{ id: examId }, readableExam(userId), ...(live ? [{ archivedAt: null }] : [])] };
  const readable = await db.mockExam.count({ where });
  if (readable === 0) throw new NotFoundError();
}

/**
 * BUG-12-a: a topic test has no time limit (its stored duration is only a safety cap) and is kept by the seed, so it
 * is not edited in the form; it can still be sat and deleted.
 */
export class ReadOnlyExamError extends Error {
  constructor() {
    super("Topic tests cannot be edited");
    this.name = "ReadOnlyExamError";
  }
}

async function editableExam(userId: string, examId: string): Promise<{ id: string; courseId: string }> {
  const exam = await ownedExam(userId, examId);
  if (exam.kind === "TOPIC_TEST") throw new ReadOnlyExamError();
  return exam;
}

/** Submitted attempts' percentages, newest first, keyed by exam. */
function bestPercent(attempts: { score: number | null; total: number; submittedAt: Date | null }[]): number | null {
  const done = attempts.filter((a) => a.submittedAt !== null && a.score !== null);
  return done.length === 0 ? null : Math.max(...done.map((a) => percentOf(a.score ?? 0, a.total)));
}

/**
 * The exams the user may sit, in number order. `scope: "private"` (FEAT-15) lists only the admin's private mock set
 * ("FA new mock 1…10", their own); the default lists everything else.
 */
export async function listMockExams(
  userId: string,
  locale: string = "en",
  scope: "shared" | "private" = "shared",
): Promise<MockExamSummary[]> {
  const privateSet = { externalId: { startsWith: PRIVATE_MOCK_PREFIX } };
  const exams = await db.mockExam.findMany({
    where: {
      AND: [
        scope === "private"
          ? { userId, ...privateSet }
          : // NOT alone would also drop exams without an externalId (SQL NULL), so keep those explicitly.
            { AND: [readableExam(userId), { OR: [{ externalId: null }, { NOT: privateSet }] }] },
        { archivedAt: null },
      ],
    },
    orderBy: [{ createdAt: "asc" }, { title: "asc" }],
    select: {
      id: true,
      kind: true,
      externalId: true,
      title: true,
      titleI18n: true,
      durationMinutes: true,
      course: { select: { title: true, titleI18n: true } },
      questions: { orderBy: { position: "asc" }, select: { question: { select: { caseId: true, marks: true } } } },
      attempts: { where: { userId }, select: { score: true, total: true, submittedAt: true } },
    },
  });
  return [...exams].sort(byTitle).map((exam) => ({
    id: exam.id,
    kind: exam.kind,
    seeded: exam.externalId !== null,
    title: exam.title,
    titleTr: titleTranslation(exam.titleI18n, locale),
    courseTitle: exam.course.title,
    questionCount: questionCountOf(exam.questions.map((q) => q.question)),
    durationMinutes: exam.durationMinutes,
    bestPercent: bestPercent(exam.attempts),
  }));
}

const BANK_SELECT = {
  id: true,
  title: true,
  modules: {
    orderBy: { position: "asc" },
    select: {
      title: true,
      questions: {
        where: { caseId: null },
        orderBy: { position: "asc" },
        select: { id: true, prompt: true, type: true },
      },
      cases: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          title: true,
          questions: { select: { type: true, marks: true } },
        },
      },
    },
  },
} as const satisfies Prisma.CourseSelect;

/** Every course of the owner with its question bank: single questions and whole cases. */
export async function getCourseBanks(userId: string): Promise<CourseBank[]> {
  const courses = await db.course.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: BANK_SELECT,
  });
  return courses.map((course) => ({
    id: course.id,
    title: course.title,
    questions: course.modules.flatMap((m) =>
      m.questions.map((q) => ({
        id: q.id,
        prompt: q.prompt.slice(0, PROMPT_PREVIEW),
        type: q.type,
        moduleTitle: m.title,
      })),
    ),
    cases: course.modules.flatMap((m) =>
      m.cases
        .filter((c) => c.questions.length > 0)
        .map((c) => ({
          id: c.id,
          title: c.title,
          moduleTitle: m.title,
          partCount: c.questions.length,
          marks: c.questions.reduce((sum, q) => sum + q.marks, 0),
          written: c.questions.some((q) => q.type === "WRITTEN"),
        })),
    ),
  }));
}

type Bank = { singleIds: string[]; cases: BankCase[] };

async function loadBank(userId: string, courseId: string): Promise<Bank> {
  const course = await db.course.findFirst({
    where: { id: courseId, userId },
    select: {
      modules: {
        orderBy: { position: "asc" },
        select: {
          questions: {
            where: { caseId: null },
            orderBy: { position: "asc" },
            select: { id: true },
          },
          cases: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              questions: {
                orderBy: { position: "asc" },
                select: { id: true, type: true },
              },
            },
          },
        },
      },
    },
  });
  if (!course) throw new NotFoundError();
  return {
    singleIds: course.modules.flatMap((m) => m.questions.map((q) => q.id)),
    cases: course.modules
      .flatMap((m) => m.cases.map((c) => ({ id: c.id, parts: c.questions })))
      .filter((c) => c.parts.length > 0),
  };
}

/** Resolves the form's choice into ordered exam slots; only questions of the exam's own course are accepted. */
async function resolveSlots(userId: string, input: MockExamInput, random?: () => number) {
  const bank = await loadBank(userId, input.courseId);
  if (input.mode === "random") {
    const singles = new Set(pickRandom(bank.singleIds, input.randomCount, random));
    const cases = new Set(pickRandom(bank.cases, input.randomCases, random));
    return orderExamQuestions(
      bank.singleIds.filter((id) => singles.has(id)),
      bank.cases.filter((c) => cases.has(c)),
    );
  }
  const wantedSingles = new Set(input.questionIds);
  const wantedCases = new Set(input.caseIds);
  const singles = bank.singleIds.filter((id) => wantedSingles.has(id));
  const cases = bank.cases.filter((c) => wantedCases.has(c.id));
  if (singles.length !== wantedSingles.size || cases.length !== wantedCases.size) throw new NotFoundError();
  return orderExamQuestions(singles, cases);
}

export class EmptyExamError extends Error {
  constructor() {
    super("The course has no questions to draw");
    this.name = "EmptyExamError";
  }
}

export async function createMockExam(
  userId: string,
  input: MockExamInput,
  random?: () => number,
): Promise<{ id: string }> {
  const slots = await resolveSlots(userId, input, random);
  if (slots.length === 0) throw new EmptyExamError();
  return db.mockExam.create({
    data: {
      userId,
      courseId: input.courseId,
      title: input.title,
      durationMinutes: input.durationMinutes,
      passPercent: input.passPercent,
      questions: { create: slots },
    },
    select: { id: true },
  });
}

/** Form values for editing; `locked` = attempts exist, so the question set (and course) can no longer change. */
export async function getMockExamForEdit(userId: string, examId: string): Promise<MockExamInput & { locked: boolean }> {
  await editableExam(userId, examId);
  const exam = await db.mockExam.findUniqueOrThrow({
    where: { id: examId },
    select: {
      title: true,
      courseId: true,
      durationMinutes: true,
      passPercent: true,
      _count: { select: { attempts: true } },
      questions: {
        orderBy: { position: "asc" },
        select: { question: { select: { id: true, caseId: true } } },
      },
    },
  });
  const questions = exam.questions.map((q) => q.question);
  return {
    title: exam.title,
    courseId: exam.courseId,
    durationMinutes: exam.durationMinutes,
    passPercent: exam.passPercent,
    mode: "pick",
    randomCount: 0,
    randomCases: 0,
    questionIds: questions.filter((q) => q.caseId === null).map((q) => q.id),
    caseIds: [...new Set(questions.flatMap((q) => (q.caseId ? [q.caseId] : [])))],
    locked: exam._count.attempts > 0,
  };
}

/** Updates the exam; once attempts exist only title, duration and pass mark change (past results stay stable). */
export async function updateMockExam(
  userId: string,
  examId: string,
  input: MockExamInput,
  random?: () => number,
): Promise<void> {
  const exam = await editableExam(userId, examId);
  const details = {
    title: input.title,
    durationMinutes: input.durationMinutes,
    passPercent: input.passPercent,
  };
  const attempts = await db.examAttempt.count({
    where: { mockExamId: examId },
  });
  if (attempts > 0) {
    await db.mockExam.update({ where: { id: exam.id }, data: details });
    return;
  }
  const slots = await resolveSlots(userId, input, random);
  if (slots.length === 0) throw new EmptyExamError();
  await db.$transaction([
    db.mockExamQuestion.deleteMany({ where: { mockExamId: examId } }),
    db.mockExam.update({
      where: { id: examId },
      data: {
        ...details,
        courseId: input.courseId,
        questions: { create: slots },
      },
    }),
  ]);
}

/** An exam from the question bank (FA/FR mocks, part and topic tests) is kept; only its attempts can be deleted. */
export class SeededExamError extends Error {
  constructor() {
    super("Exams from the question bank cannot be deleted");
    this.name = "SeededExamError";
  }
}

export async function deleteMockExam(userId: string, examId: string): Promise<void> {
  const exam = await ownedExam(userId, examId);
  if (exam.externalId) throw new SeededExamError();
  await db.mockExam.delete({ where: { id: examId } });
}

/** Deletes one attempt (with its answers); the exam stays. Returns the exam id. */
export async function deleteAttempt(userId: string, attemptId: string): Promise<{ examId: string }> {
  const attempt = await ownedAttempt(userId, attemptId);
  await db.examAttempt.delete({ where: { id: attempt.id } });
  return { examId: attempt.mockExamId };
}

/** "FA mock 2" before "FA mock 10": titles compared with their numbers as numbers. */
export const byTitle = (a: { title: string }, b: { title: string }): number =>
  a.title.localeCompare(b.title, "en", { numeric: true });

type AttemptRecord = {
  id: string;
  startedAt: Date;
  endsAt: Date;
  submittedAt: Date | null;
  score: number | null;
  total: number;
  answers: { id: string }[];
};

function toAttemptRow(a: AttemptRecord, passPercent: number, now: number): AttemptRow {
  return {
    id: a.id,
    startedAt: a.startedAt.toISOString(),
    // An unsubmitted attempt past its end is submitted the next time it is opened.
    inProgress: a.submittedAt === null && a.endsAt.getTime() > now,
    score: a.score,
    total: a.total,
    percent: a.score === null ? null : percentOf(a.score, a.total),
    passed: a.score === null ? null : isPassed(a.score, a.total, passPercent),
    durationSeconds: a.submittedAt ? Math.round((a.submittedAt.getTime() - a.startedAt.getTime()) / 1000) : null,
    pendingWritten: a.answers.length,
  };
}

/** Questions per section as the owner sees them (a multi-task case counts once). */
function sectionCounts(
  questions: { section: Section; question: { caseId: string | null; marks: number } }[],
): { section: Section; count: number }[] {
  const numbers = numberSlots(questions.map((q) => q.question));
  return (["A", "B", "C"] as Section[])
    .map((section) => ({
      section,
      count: new Set(numbers.filter((_, i) => questions[i]?.section === section).map((n) => n.number)).size,
    }))
    .filter((s) => s.count > 0);
}

export async function getMockExam(userId: string, examId: string, locale: string = "en"): Promise<MockExamDetail> {
  await readableExamById(userId, examId);
  const exam = await db.mockExam.findUniqueOrThrow({
    where: { id: examId },
    select: {
      id: true,
      title: true,
      titleI18n: true,
      kind: true,
      externalId: true,
      archivedAt: true,
      durationMinutes: true,
      passPercent: true,
      course: { select: { id: true, title: true, titleI18n: true } },
      questions: {
        orderBy: { position: "asc" },
        select: { section: true, question: { select: { marks: true, caseId: true } } },
      },
      attempts: {
        where: { userId },
        orderBy: { startedAt: "desc" },
        select: {
          id: true,
          startedAt: true,
          endsAt: true,
          submittedAt: true,
          score: true,
          total: true,
          answers: { where: { marked: false }, select: { id: true } },
        },
      },
    },
  });
  const now = Date.now();
  const attempts = exam.attempts.map((a) => toAttemptRow(a, exam.passPercent, now));
  return {
    id: exam.id,
    title: exam.title,
    titleTr: titleTranslation(exam.titleI18n, locale),
    courseId: exam.course.id,
    courseTitle: exam.course.title,
    durationMinutes: exam.durationMinutes,
    untimed: exam.kind === "TOPIC_TEST",
    seeded: exam.externalId !== null,
    archived: exam.archivedAt !== null,
    passPercent: exam.passPercent,
    questionCount: questionCountOf(exam.questions.map((q) => q.question)),
    totalMarks: exam.questions.reduce((sum, q) => sum + q.question.marks, 0),
    sections: sectionCounts(exam.questions),
    attempts,
  };
}

// ---------- attempts ----------

type OwnedAttempt = {
  id: string;
  mockExamId: string;
  startedAt: Date;
  endsAt: Date;
  submittedAt: Date | null;
};

async function ownedAttempt(userId: string, attemptId: string): Promise<OwnedAttempt> {
  const attempt = await db.examAttempt.findFirst({
    where: { id: attemptId, userId },
    select: {
      id: true,
      mockExamId: true,
      startedAt: true,
      endsAt: true,
      submittedAt: true,
    },
  });
  if (!attempt) throw new NotFoundError();
  return attempt;
}

/** Resumes the running attempt, or submits expired ones and starts a new one with a server-side end time. */
export async function startAttempt(userId: string, examId: string, now: Date = new Date()): Promise<{ id: string }> {
  // BUG-14-a: an archived (replaced) mock keeps its history but takes no new attempts.
  await readableExamById(userId, examId, { live: true });
  const open = await db.examAttempt.findMany({
    where: { mockExamId: examId, userId, submittedAt: null },
    select: { id: true, endsAt: true },
  });
  const running = open.find((attempt) => attempt.endsAt > now);
  if (running) return { id: running.id };
  for (const attempt of open) await submitAttempt(userId, attempt.id, now);
  const exam = await db.mockExam.findUniqueOrThrow({
    where: { id: examId },
    select: {
      durationMinutes: true,
      questions: { select: { question: { select: { marks: true } } } },
    },
  });
  if (exam.questions.length === 0) throw new EmptyExamError();
  return db.examAttempt.create({
    data: {
      userId,
      mockExamId: examId,
      startedAt: now,
      endsAt: new Date(now.getTime() + exam.durationMinutes * 60_000),
      total: exam.questions.reduce((sum, q) => sum + q.question.marks, 0),
    },
    select: { id: true },
  });
}

const ANSWER_SELECT = {
  questionId: true,
  selectedOptionIds: true,
  numberAnswer: true,
  textAnswer: true,
  rowAnswers: true,
} as const;

/** FEAT-13: the statements of a PROFORMA part with their translated titles and labels (no answers). */
function statementViews(proforma: unknown, translated: unknown): StatementView[] {
  const statements = readStatements(proforma);
  const tr = readStatementTranslation(translated);
  let line = 0;
  return statements.map((s, i) => ({
    title: s.title,
    titleTr: translationOf(s.title, tr?.titles[i]),
    lines: s.lines.map((l) => {
      const labelTr = translationOf(l.label, tr?.labels[line]);
      line += 1;
      return { label: l.label, labelTr, marks: l.marks };
    }),
  }));
}

/** FEAT-11: translations of the current locale ride along with every text field. */
const sessionSlotSelect = (locale: string) =>
  ({
    section: true,
    question: {
      select: {
        id: true,
        type: true,
        prompt: true,
        marks: true,
        proforma: true,
        translations: { ...inLocale(locale), select: { prompt: true, proforma: true } },
        options: {
          orderBy: { position: "asc" },
          select: { id: true, text: true, translations: { ...inLocale(locale), select: { text: true } } },
        },
        case: {
          select: {
            id: true,
            title: true,
            scenario: true,
            translations: { ...inLocale(locale), select: { title: true, scenario: true } },
          },
        },
      },
    },
  }) as const satisfies Prisma.MockExamQuestionSelect;

type SessionSlot = Prisma.MockExamQuestionGetPayload<{ select: ReturnType<typeof sessionSlotSelect> }>;
type SavedRecord = Prisma.ExamAnswerGetPayload<{ select: typeof ANSWER_SELECT }>;

function toExamQuestion(
  { section, question: q }: SessionSlot,
  { number, part }: SlotNumber,
  saved?: SavedRecord,
): ExamQuestion {
  const text = localizeQuestion(q);
  return {
    id: q.id,
    number,
    part,
    section,
    type: q.type,
    prompt: text.prompt,
    marks: q.marks,
    options: text.options,
    case: q.case && text.case ? { id: q.case.id, ...text.case } : null,
    translation: text.translation,
    statements: q.type === "PROFORMA" ? statementViews(q.proforma, q.translations[0]?.proforma) : null,
    answer: {
      optionIds: saved?.selectedOptionIds ?? [],
      number: saved?.numberAnswer?.toString() ?? null,
      text: saved?.textAnswer ?? null,
      rows: saved?.rowAnswers ?? [],
    },
  };
}

/** The exam screen's data, without correct answers; null when the attempt is (or has just been) submitted. */
export async function getAttemptSession(
  userId: string,
  attemptId: string,
  now: Date = new Date(),
  locale: string = "en",
): Promise<AttemptSession | null> {
  const attempt = await ownedAttempt(userId, attemptId);
  if (attempt.submittedAt) return null;
  if (attempt.endsAt <= now) {
    await submitAttempt(userId, attemptId, now);
    return null;
  }
  const [exam, slots, answers] = await Promise.all([
    db.mockExam.findUniqueOrThrow({
      where: { id: attempt.mockExamId },
      select: { id: true, title: true, titleI18n: true, kind: true },
    }),
    db.mockExamQuestion.findMany({
      where: { mockExamId: attempt.mockExamId },
      orderBy: { position: "asc" },
      select: sessionSlotSelect(locale),
    }),
    db.examAnswer.findMany({ where: { examAttemptId: attemptId }, select: ANSWER_SELECT }),
  ]);
  const byQuestion = new Map(answers.map((a) => [a.questionId, a]));
  const numbers = numberSlots(slots.map((s) => ({ caseId: s.question.case?.id ?? null, marks: s.question.marks })));
  return {
    attemptId,
    examId: exam.id,
    examTitle: exam.title,
    examTitleTr: titleTranslation(exam.titleI18n, locale),
    untimed: exam.kind === "TOPIC_TEST",
    endsAt: attempt.endsAt.toISOString(),
    serverNow: now.toISOString(),
    questions: slots.map((slot, index) =>
      toExamQuestion(slot, numbers[index] ?? { number: index + 1, part: null }, byQuestion.get(slot.question.id)),
    ),
  };
}

/** Saves one answer while the attempt runs; anything after `endsAt` is rejected. */
export async function saveAnswer(
  userId: string,
  attemptId: string,
  input: ExamAnswerInput,
  now: Date = new Date(),
): Promise<void> {
  const attempt = await ownedAttempt(userId, attemptId);
  if (attempt.submittedAt || attempt.endsAt <= now) throw new AttemptClosedError();
  const slot = await db.mockExamQuestion.findFirst({
    where: { mockExamId: attempt.mockExamId, questionId: input.questionId },
    select: {
      question: { select: { type: true, proforma: true, options: { select: { id: true } } } },
    },
  });
  if (!slot) throw new NotFoundError();
  const { type, options } = slot.question;
  const known = new Set(options.map((o) => o.id));
  if (input.optionIds.some((id) => !known.has(id))) throw new NotFoundError();
  const chosen = [...new Set(input.optionIds)];
  const parsed = type === "NUMBER" ? parseNumberAnswer(input.number) : null;
  const data = {
    selectedOptionIds:
      type === "MULTIPLE" ? chosen : type === "SINGLE" || type === "TRUE_FALSE" ? chosen.slice(0, 1) : [],
    numberAnswer: parsed === null ? null : String(parsed),
    textAnswer: type === "WRITTEN" && input.text ? input.text : null,
    rowAnswers:
      type === "PROFORMA" ? (input.rows ?? []).slice(0, linesOf(readStatements(slot.question.proforma)).length) : [],
  };
  await db.examAnswer.upsert({
    where: {
      examAttemptId_questionId: {
        examAttemptId: attemptId,
        questionId: input.questionId,
      },
    },
    create: { examAttemptId: attemptId, questionId: input.questionId, ...data },
    update: data,
  });
}

type GradableQuestion = {
  id: string;
  type: MarkableType;
  marks: number;
  numberAnswer: { toString(): string } | null;
  proforma: unknown;
  options: { id: string; isCorrect: boolean }[];
};
type Graded = { questionId: string; isCorrect: boolean; marked: boolean; points: number; awarded?: number[] };

/** All-or-nothing grade of one answer; a written answer waits for self-marking unless it is empty. */
function gradeAnswer(q: GradableQuestion, answer?: SavedRecord): Graded {
  if (q.type === "WRITTEN")
    return { questionId: q.id, isCorrect: false, marked: !answer?.textAnswer?.trim(), points: 0 };
  if (q.type === "PROFORMA") {
    // FEAT-13: each correct line earns its marks; the points are kept in awardedPoints[0].
    const { points, allCorrect } = markStatements(readStatements(q.proforma), answer?.rowAnswers ?? []);
    return { questionId: q.id, isCorrect: allCorrect, marked: true, points, awarded: [points] };
  }
  const isCorrect = answer
    ? markAnswer(
        {
          type: q.type,
          correctOptionIds: q.options.filter((o) => o.isCorrect).map((o) => o.id),
          numberAnswer: q.numberAnswer?.toString() ?? null,
        },
        { optionIds: answer.selectedOptionIds, number: answer.numberAnswer?.toString() ?? null },
      )
    : false;
  return { questionId: q.id, isCorrect, marked: true, points: isCorrect ? q.marks : 0 };
}

/**
 * Scores the attempt with the shared all-or-nothing marking. Written answers wait for self-marking
 * (an empty written answer scores 0 and needs no marking). Submitting twice changes nothing.
 */
export async function submitAttempt(
  userId: string,
  attemptId: string,
  now: Date = new Date(),
): Promise<{ id: string }> {
  const attempt = await ownedAttempt(userId, attemptId);
  if (attempt.submittedAt) return { id: attempt.id };
  const [slots, answers] = await Promise.all([
    db.mockExamQuestion.findMany({
      where: { mockExamId: attempt.mockExamId },
      select: {
        question: {
          select: {
            id: true,
            type: true,
            marks: true,
            numberAnswer: true,
            proforma: true,
            options: { select: { id: true, isCorrect: true } },
          },
        },
      },
    }),
    db.examAnswer.findMany({ where: { examAttemptId: attemptId }, select: ANSWER_SELECT }),
  ]);
  const byQuestion = new Map(answers.map((a) => [a.questionId, a]));
  const graded = slots.map(({ question }) => gradeAnswer(question, byQuestion.get(question.id)));
  await db.$transaction([
    ...graded.map(({ questionId, isCorrect, marked, awarded }) =>
      db.examAnswer.upsert({
        where: { examAttemptId_questionId: { examAttemptId: attemptId, questionId } },
        create: {
          examAttemptId: attemptId,
          questionId,
          isCorrect,
          marked,
          ...(awarded ? { awardedPoints: awarded } : {}),
        },
        update: { isCorrect, marked, ...(awarded ? { awardedPoints: awarded } : {}) },
      }),
    ),
    db.examAttempt.update({
      where: { id: attemptId },
      data: {
        submittedAt: now < attempt.endsAt ? now : attempt.endsAt,
        score: graded.reduce((sum, g) => sum + g.points, 0),
      },
    }),
  ]);
  return { id: attempt.id };
}

/** Saves the guide points the owner awarded to a written answer and recomputes the attempt's score. */
export async function markWrittenAnswer(
  userId: string,
  attemptId: string,
  input: MarkWrittenInput,
): Promise<{ score: number }> {
  const attempt = await ownedAttempt(userId, attemptId);
  if (!attempt.submittedAt) throw new NotFoundError();
  const answer = await db.examAnswer.findUnique({
    where: {
      examAttemptId_questionId: {
        examAttemptId: attemptId,
        questionId: input.questionId,
      },
    },
    select: { question: { select: { type: true, markingGuide: true } } },
  });
  if (!answer || answer.question.type !== "WRITTEN") throw new NotFoundError();
  const guide = readGuide(answer.question.markingGuide);
  const awarded = [...new Set(input.awarded)].filter((index) => index < guide.length).sort((a, b) => a - b);
  await db.examAnswer.update({
    where: {
      examAttemptId_questionId: {
        examAttemptId: attemptId,
        questionId: input.questionId,
      },
    },
    data: { awardedPoints: awarded, marked: true },
  });
  const rows = await db.examAnswer.findMany({
    where: { examAttemptId: attemptId },
    select: {
      isCorrect: true,
      awardedPoints: true,
      question: { select: { type: true, marks: true, markingGuide: true } },
    },
  });
  const score = rows.reduce(
    (sum, row) =>
      sum +
      (row.question.type === "WRITTEN"
        ? writtenPoints(readGuide(row.question.markingGuide), row.awardedPoints)
        : row.question.type === "PROFORMA"
          ? (row.awardedPoints[0] ?? 0)
          : row.isCorrect
            ? row.question.marks
            : 0),
    0,
  );
  await db.examAttempt.update({ where: { id: attemptId }, data: { score } });
  return { score };
}

const resultSlotSelect = (locale: string) =>
  ({
    section: true,
    question: {
      select: {
        id: true,
        type: true,
        prompt: true,
        marks: true,
        numberAnswer: true,
        modelAnswer: true,
        markingGuide: true,
        explanation: true,
        commonMistakes: true,
        proforma: true,
        translations: {
          ...inLocale(locale),
          select: {
            prompt: true,
            explanation: true,
            modelAnswer: true,
            markingGuide: true,
            commonMistakes: true,
            proforma: true,
          },
        },
        options: {
          orderBy: { position: "asc" },
          select: {
            id: true,
            text: true,
            isCorrect: true,
            note: true,
            translations: { ...inLocale(locale), select: { text: true, note: true } },
          },
        },
        case: {
          select: {
            id: true,
            title: true,
            scenario: true,
            translations: { ...inLocale(locale), select: { title: true, scenario: true } },
          },
        },
      },
    },
  }) as const satisfies Prisma.MockExamQuestionSelect;

const RESULT_ANSWER_SELECT = { ...ANSWER_SELECT, awardedPoints: true, marked: true, isCorrect: true } as const;

type ResultSlot = Prisma.MockExamQuestionGetPayload<{ select: ReturnType<typeof resultSlotSelect> }>;
type ResultAnswer = Prisma.ExamAnswerGetPayload<{ select: typeof RESULT_ANSWER_SELECT }>;

/** FEAT-13: each line of a statement part with the figure given, the answer and whether it is right. */
function statementResults(proforma: unknown, translated: unknown, typed: string[]): StatementResult[] {
  const views = statementViews(proforma, translated);
  const lines = linesOf(readStatements(proforma));
  let index = 0;
  return views.map((view) => ({
    ...view,
    lines: view.lines.map((line) => {
      const source = lines[index];
      const given = typed[index] ?? "";
      index += 1;
      return { ...line, answer: source?.answer ?? 0, given, correct: source ? lineCorrect(source, given) : false };
    }),
  }));
}

function toResultQuestion(
  { section, question: q }: ResultSlot,
  { number, part }: SlotNumber,
  answer?: ResultAnswer,
): ResultQuestion {
  const t = q.translations[0];
  const text = localizeQuestion(q);
  const guide = readGuide(q.markingGuide);
  const guideTr = t ? readGuide(t.markingGuide) : [];
  const awarded = answer?.awardedPoints ?? [];
  const isCorrect = answer?.isCorrect ?? false;
  const marked = answer?.marked ?? true;
  const points =
    q.type === "WRITTEN"
      ? marked
        ? writtenPoints(guide, awarded)
        : 0
      : q.type === "PROFORMA"
        ? (awarded[0] ?? 0)
        : isCorrect
          ? q.marks
          : 0;
  const statements = q.type === "PROFORMA" ? statementResults(q.proforma, t?.proforma, answer?.rowAnswers ?? []) : null;
  return {
    id: q.id,
    number,
    part,
    section,
    type: q.type,
    prompt: text.prompt,
    marks: q.marks,
    points,
    isCorrect,
    options: q.options.map((o) => ({
      id: o.id,
      text: o.text,
      textTr: translationOf(o.text, o.translations[0]?.text),
      isCorrect: o.isCorrect,
      selected: answer?.selectedOptionIds.includes(o.id) ?? false,
    })),
    mistakes:
      answer && !isCorrect && q.type !== "WRITTEN"
        ? bilingualMistakes(q, {
            optionIds: answer.selectedOptionIds,
            number: answer.numberAnswer?.toString() ?? null,
          })
        : [],
    givenNumber: answer?.numberAnswer?.toString() ?? null,
    correctNumber: q.numberAnswer?.toString() ?? null,
    text: answer?.textAnswer ?? null,
    explanation: q.explanation,
    explanationTr: translationOf(q.explanation, t?.explanation),
    case: q.case && text.case ? { id: q.case.id, ...text.case } : null,
    modelAnswer: q.modelAnswer,
    modelAnswerTr: translationOf(q.modelAnswer, t?.modelAnswer),
    statements,
    translation: text.translation ? { prompt: text.translation.prompt, case: text.translation.case } : null,
    guide,
    guideTr: guide.map((g, i) => translationOf(g.point, guideTr[i]?.point)),
    awarded,
    marked,
  };
}

/** The results of a submitted attempt (an expired one is submitted first); null while it still runs. */
export async function getAttemptResult(
  userId: string,
  attemptId: string,
  now: Date = new Date(),
  locale: string = "en",
): Promise<AttemptResult | null> {
  const owned = await ownedAttempt(userId, attemptId);
  if (!owned.submittedAt) {
    if (owned.endsAt > now) return null;
    await submitAttempt(userId, attemptId, now);
  }
  const attempt = await db.examAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    select: {
      startedAt: true,
      submittedAt: true,
      score: true,
      total: true,
      mockExam: { select: { id: true, title: true, titleI18n: true, passPercent: true, archivedAt: true } },
      answers: { select: RESULT_ANSWER_SELECT },
    },
  });
  const slots = await db.mockExamQuestion.findMany({
    where: { mockExamId: attempt.mockExam.id },
    orderBy: { position: "asc" },
    select: resultSlotSelect(locale),
  });
  const byQuestion = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const numbers = numberSlots(slots.map((s) => ({ caseId: s.question.case?.id ?? null, marks: s.question.marks })));
  const questions = slots.map((slot, index) =>
    toResultQuestion(slot, numbers[index] ?? { number: index + 1, part: null }, byQuestion.get(slot.question.id)),
  );
  const score = attempt.score ?? 0;
  const submittedAt = attempt.submittedAt ?? now;
  return {
    attemptId,
    examId: attempt.mockExam.id,
    examTitle: attempt.mockExam.title,
    examTitleTr: titleTranslation(attempt.mockExam.titleI18n, locale),
    archived: attempt.mockExam.archivedAt !== null,
    passPercent: attempt.mockExam.passPercent,
    startedAt: attempt.startedAt.toISOString(),
    durationSeconds: Math.round((submittedAt.getTime() - attempt.startedAt.getTime()) / 1000),
    score,
    total: attempt.total,
    percent: percentOf(score, attempt.total),
    passed: isPassed(score, attempt.total, attempt.mockExam.passPercent),
    pendingWritten: questions.filter((q) => q.type === "WRITTEN" && !q.marked).length,
    sections: sectionScores(questions.map((q) => ({ section: q.section, marks: q.marks, points: q.points }))),
    questions,
  };
}
