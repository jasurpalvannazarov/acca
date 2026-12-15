import { z } from "zod";
import type { Bilingual, ContentText } from "@/lib/content-locale";
import type { MarkableType } from "@/lib/marking";

export const SECTIONS = ["A", "B", "C"] as const;
export type Section = (typeof SECTIONS)[number];

export const idSchema = z.string().min(1).max(64);

const ids = (max: number) => z.array(idSchema).max(max);

/**
 * The mock exam form. Questions are either drawn at random (N single questions + K whole cases from the course)
 * or hand-picked. Messages are next-intl keys under "mockExams.validation".
 */
export const mockExamInputSchema = z
  .object({
    title: z.string().trim().min(1, { message: "titleRequired" }).max(120, { message: "titleTooLong" }),
    courseId: z.string().min(1, { message: "courseRequired" }).max(64),
    durationMinutes: z
      .number({ message: "durationInvalid" })
      .int({ message: "durationInvalid" })
      .min(1, { message: "durationInvalid" })
      .max(300, { message: "durationInvalid" }),
    passPercent: z
      .number({ message: "passInvalid" })
      .int({ message: "passInvalid" })
      .min(1, { message: "passInvalid" })
      .max(100, { message: "passInvalid" }),
    mode: z.enum(["random", "pick"]),
    randomCount: z
      .number({ message: "countInvalid" })
      .int({ message: "countInvalid" })
      .min(0, { message: "countInvalid" })
      .max(200, { message: "countInvalid" }),
    randomCases: z
      .number({ message: "countInvalid" })
      .int({ message: "countInvalid" })
      .min(0, { message: "countInvalid" })
      .max(20, { message: "countInvalid" }),
    questionIds: ids(500),
    caseIds: ids(50),
  })
  .superRefine((value, ctx) => {
    const empty =
      value.mode === "random"
        ? value.randomCount + value.randomCases === 0
        : value.questionIds.length + value.caseIds.length === 0;
    if (empty)
      ctx.addIssue({
        code: "custom",
        message: "questionsRequired",
        path: ["questionIds"],
      });
  });

export type MockExamInput = z.infer<typeof mockExamInputSchema>;

export const examAnswerSchema = z.object({
  questionId: idSchema,
  optionIds: ids(6),
  number: z.string().max(50).nullable(),
  text: z.string().max(20_000).nullable(),
  /** FEAT-13: one typed figure per line of a statement part. */
  rows: z.array(z.string().max(30)).max(80).optional(),
});
export type ExamAnswerInput = z.infer<typeof examAnswerSchema>;

export const markWrittenSchema = z.object({
  questionId: idSchema,
  awarded: z.array(z.number().int().min(0).max(50)).max(50),
});
export type MarkWrittenInput = z.infer<typeof markWrittenSchema>;

export type GuidePoint = { point: string; marks: number };

/** Reads the stored marking guide (Json) defensively; anything malformed becomes an empty guide. */
export function readGuide(raw: unknown): GuidePoint[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const { point, marks } = item as { point?: unknown; marks?: unknown };
    return typeof point === "string" && typeof marks === "number" ? [{ point, marks }] : [];
  });
}

/** Points earned by a self-marked written answer: the sum of the awarded guide points (unknown indexes ignored). */
export function writtenPoints(guide: GuidePoint[], awarded: number[]): number {
  return [...new Set(awarded)].reduce((sum, index) => sum + (guide[index]?.marks ?? 0), 0);
}

export type BankCase = {
  id: string;
  parts: { id: string; type: MarkableType }[];
};
export type ExamSlot = {
  questionId: string;
  section: Section;
  position: number;
};

/**
 * Orders an exam like the real one: single questions in Section A, then whole cases — objective cases in
 * Section B, cases with a written part in Section C — each case's parts in order.
 */
export function orderExamQuestions(singleIds: string[], cases: BankCase[]): ExamSlot[] {
  const sectionOf = (bankCase: BankCase): Section => (bankCase.parts.some((p) => p.type === "WRITTEN") ? "C" : "B");
  const ordered: { questionId: string; section: Section }[] = [
    ...singleIds.map((questionId) => ({ questionId, section: "A" as const })),
    ...cases
      .filter((c) => sectionOf(c) === "B")
      .flatMap((c) => c.parts.map((p) => ({ questionId: p.id, section: "B" as const }))),
    ...cases
      .filter((c) => sectionOf(c) === "C")
      .flatMap((c) => c.parts.map((p) => ({ questionId: p.id, section: "C" as const }))),
  ];
  return ordered.map((slot, index) => ({ ...slot, position: index + 1 }));
}

/** Picks `count` items at random (Fisher–Yates on a copy); `random` is injectable for tests. */
export function pickRandom<T>(items: readonly T[], count: number, random: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy.slice(0, Math.max(0, count));
}

export type ScoredRow = { section: Section; marks: number; points: number };
export type SectionScore = { section: Section; score: number; total: number };

/** Marks per section, only for the sections the exam has. */
export function sectionScores(rows: ScoredRow[]): SectionScore[] {
  return SECTIONS.flatMap((section) => {
    const inSection = rows.filter((row) => row.section === section);
    if (inSection.length === 0) return [];
    return [
      {
        section,
        score: inSection.reduce((sum, row) => sum + row.points, 0),
        total: inSection.reduce((sum, row) => sum + row.marks, 0),
      },
    ];
  });
}

export { isPassed, percentOf } from "@/lib/percent";

// ---------- shapes the UI receives (never raw Prisma records) ----------

export type ExamKind = "MOCK" | "SECTION_TEST" | "TOPIC_TEST";

export type MockExamSummary = {
  id: string;
  kind: ExamKind;
  /** From the question bank: cannot be deleted (only its attempts). */
  seeded: boolean;
  title: string;
  /** FEAT-11: translation shown under the English title. */
  titleTr: string | null;
  courseTitle: string;
  questionCount: number;
  durationMinutes: number;
  bestPercent: number | null;
};

export type BankQuestion = {
  id: string;
  prompt: string;
  type: MarkableType;
  moduleTitle: string;
};
export type BankCaseSummary = {
  id: string;
  title: string;
  moduleTitle: string;
  partCount: number;
  marks: number;
  written: boolean;
};
export type CourseBank = {
  id: string;
  title: string;
  questions: BankQuestion[];
  cases: BankCaseSummary[];
};

export type AttemptRow = {
  id: string;
  startedAt: string;
  inProgress: boolean;
  score: number | null;
  total: number;
  percent: number | null;
  /** Null while the attempt runs; same rule as the results page. */
  passed: boolean | null;
  durationSeconds: number | null;
  pendingWritten: number;
};

export type MockExamDetail = {
  id: string;
  title: string;
  titleTr: string | null;
  courseId: string;
  courseTitle: string;
  durationMinutes: number;
  /** FEAT-12: topic tests have no time limit (the stored duration is only a safety cap). */
  untimed: boolean;
  /** From the question bank: cannot be deleted (only its attempts). */
  seeded: boolean;
  /** BUG-14-a: a bank mock replaced by a changed version — its history stays, no new attempts. */
  archived: boolean;
  passPercent: number;
  questionCount: number;
  totalMarks: number;
  sections: { section: Section; count: number }[];
  attempts: AttemptRow[];
};

export type SavedAnswer = {
  optionIds: string[];
  number: string | null;
  text: string | null;
  /** FEAT-13: typed figures of a statement part, one per line. */
  rows: string[];
};

/** FEAT-13: a statement as the exam screen shows it — titles and line labels only, never the answers. */
export type StatementView = {
  title: string;
  titleTr: string | null;
  lines: { label: string; labelTr: string | null; marks: number }[];
};

/** A statement in the results: each line with the figure given, the answer and whether it earned its marks. */
export type StatementResult = {
  title: string;
  titleTr: string | null;
  lines: { label: string; labelTr: string | null; marks: number; answer: number; given: string; correct: boolean }[];
};

/**
 * How exam slots are numbered (developer, 2026-12-14, after the ACCA FA specimen: 35 + 2 = 37 questions). A
 * multi-task case — parts not all worth 2 marks, e.g. an FA Section B question of 15 marks — is ONE numbered
 * question whose parts are (a), (b)…; a case of 2-mark OT parts (FR Section B) keeps one number per part.
 */
export type SlotNumber = { number: number; part: string | null };

export function numberSlots(slots: { caseId: string | null; marks: number }[]): SlotNumber[] {
  const result: SlotNumber[] = [];
  let number = 0;
  for (let i = 0; i < slots.length; ) {
    const caseId = slots[i]?.caseId ?? null;
    let end = i + 1;
    while (caseId && end < slots.length && slots[end]?.caseId === caseId) end += 1;
    const group = slots.slice(i, end);
    const multiTask = caseId !== null && group.length > 1 && group.some((s) => s.marks !== 2);
    if (multiTask) {
      number += 1;
      group.forEach((_, k) => result.push({ number, part: String.fromCharCode(97 + k) }));
    } else {
      group.forEach(() => {
        number += 1;
        result.push({ number, part: null });
      });
    }
    i = end;
  }
  return result;
}

/** The number of questions the owner sees (a multi-task case counts once). */
export const questionCountOf = (slots: { caseId: string | null; marks: number }[]): number =>
  numberSlots(slots).at(-1)?.number ?? 0;

export type ExamQuestion = {
  id: string;
  /** The question number on screen; the parts of a multi-task case share one number. */
  number: number;
  /** "a", "b"… for a part of a multi-task case, else null. */
  part: string | null;
  section: Section;
  type: MarkableType;
  prompt: string;
  marks: number;
  options: { id: string; text: string }[];
  case: { id: string; title: string; scenario: string } | null;
  /** FEAT-11: the translation in the interface language, shown under the English text. */
  translation: ContentText | null;
  /** FEAT-13: the pro forma of a statement part (PROFORMA), else null. */
  statements: StatementView[] | null;
  answer: SavedAnswer;
};

export type AttemptSession = {
  attemptId: string;
  examId: string;
  examTitle: string;
  examTitleTr: string | null;
  /** FEAT-12: no countdown and no auto-submit (topic tests). */
  untimed: boolean;
  endsAt: string;
  serverNow: string;
  questions: ExamQuestion[];
};

export type ResultQuestion = {
  id: string;
  number: number;
  part: string | null;
  section: Section;
  type: MarkableType;
  prompt: string;
  marks: number;
  points: number;
  isCorrect: boolean;
  options: {
    id: string;
    text: string;
    textTr: string | null;
    isCorrect: boolean;
    selected: boolean;
  }[];
  givenNumber: string | null;
  correctNumber: string | null;
  text: string | null;
  explanation: string | null;
  explanationTr: string | null;
  /** FEAT-10: why the given answer is wrong (FEAT-11: with its translation). */
  mistakes: Bilingual[];
  case: { id: string; title: string; scenario: string } | null;
  modelAnswer: string | null;
  modelAnswerTr: string | null;
  /** FEAT-11: the translation of the prompt and case, shown under the English text. */
  translation: { prompt: string; case: { title: string; scenario: string } | null } | null;
  /** FEAT-13: a statement part's lines with the figures given and the answers, else null. */
  statements: StatementResult[] | null;
  guide: GuidePoint[];
  /** Translations of the marking points, by position (null when none). */
  guideTr: (string | null)[];
  awarded: number[];
  marked: boolean;
};

export type AttemptResult = {
  attemptId: string;
  examId: string;
  examTitle: string;
  examTitleTr: string | null;
  /** BUG-14-a: the exam was replaced by a changed version (no "sit again"). */
  archived: boolean;
  passPercent: number;
  startedAt: string;
  durationSeconds: number;
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  pendingWritten: number;
  sections: SectionScore[];
  questions: ResultQuestion[];
};

/** "h:mm:ss" (or "m:ss" under an hour) — used for the countdown and time taken. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number): string => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
