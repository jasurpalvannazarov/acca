import { z } from "zod";
import { PRIVATE_MOCK_PREFIX } from "@/lib/private-mocks";

/** The two papers whose mock exams ship as data files, with the real exam format each file must follow. */
export const PAPERS = {
  FA: {
    folder: "fa",
    courseTitle: "FA — Financial Accounting",
    durationMinutes: 120,
    areas: {
      A: "A. The context and purpose of financial reporting",
      B: "B. The qualitative characteristics of financial information",
      C: "C. The use of double-entry and accounting systems",
      D: "D. Recording transactions and events",
      E: "E. Preparing a trial balance",
      F: "F. Preparing basic financial statements",
      G: "G. Preparing simple consolidated financial statements",
      H: "H. Interpretation of financial statements",
    },
    sectionA: 35,
    sectionTests: [
      { id: "FA-T1", areas: ["A", "B", "C"] },
      { id: "FA-T2", areas: ["D", "E"] },
      { id: "FA-T3", areas: ["F", "G", "H"] },
    ],
    sectionB: { cases: 2, marks: 15, areas: ["F", "G"], parts: null },
    sectionC: null,
  },
  FR: {
    folder: "fr",
    courseTitle: "FR — Financial Reporting",
    durationMinutes: 180,
    areas: {
      A: "A. The conceptual and regulatory framework for financial reporting",
      B: "B. Accounting for transactions in financial statements",
      C: "C. Analysing and interpreting the financial statements of single entities and groups",
      D: "D. Preparation of financial statements",
    },
    sectionA: 15,
    sectionTests: [
      { id: "FR-T1", areas: ["A", "B"] },
      { id: "FR-T2", areas: ["C", "D"] },
    ],
    sectionB: { cases: 3, marks: 10, areas: null, parts: { count: 5, marks: 2 } },
    sectionC: { cases: 2, marks: 20, areas: ["C", "D"], parts: null },
  },
} as const;

export type Paper = keyof typeof PAPERS;

/**
 * FEAT-15: a private set of extra mocks — same exam format as its paper, its own folder and a course that is never
 * shared (only the admin sees it). Exam ids start with `idPrefix` (e.g. "FA-N01"), titles "FA new mock 1".
 */
export const PRIVATE_SETS = {
  FAN: {
    paper: "FA",
    folder: "fa-new",
    idPrefix: PRIVATE_MOCK_PREFIX,
    courseTitle: "FA — new mocks",
    courseTitleI18n: { ru: "FA — новые пробные экзамены", uz: "FA — yangi sinov imtihonlari" },
  },
} as const satisfies Record<
  string,
  { paper: Paper; folder: string; idPrefix: string; courseTitle: string; courseTitleI18n: Record<"ru" | "uz", string> }
>;
export type PrivateSet = keyof typeof PRIVATE_SETS;

/** "FA new mock 3" → its ru/uz titles. */
export function privateMockTitleI18n(number: number): Record<"ru" | "uz", string> {
  return { ru: `FA новый пробный экзамен ${number}`, uz: `FA yangi sinov imtihoni ${number}` };
}

const text = z.string().trim().min(1);
const id = z.string().regex(/^(FA|FR)-[MN]\d{2}(-[ABC]\d{1,2}(-\d{1,2})?)?$/, { message: "id format" });

const objectiveBase = {
  id,
  marks: z.number().int().min(1).max(20),
  prompt: text,
  explanation: text,
};

const choice = (type: "single" | "multi" | "truefalse") =>
  z.object({
    ...objectiveBase,
    type: z.literal(type),
    options: z.array(text).min(2).max(6),
    correct: z.array(z.number().int().min(0)).min(1),
    /** FEAT-10: one entry per option — why it is wrong; null for correct options. */
    optionNotes: z.array(text.nullable()).optional(),
  });

export const objectiveQuestionSchema = z
  .discriminatedUnion("type", [
    choice("single"),
    choice("multi"),
    choice("truefalse"),
    z.object({
      ...objectiveBase,
      type: z.literal("number"),
      correct: z.number().finite(),
      /** FEAT-10: typical wrong results and what each one means. */
      commonMistakes: z.array(z.object({ answer: z.number().finite(), note: text })).optional(),
    }),
  ])
  .superRefine((q, ctx) => {
    const issue = (message: string): void => ctx.addIssue({ code: "custom", message });
    if (q.type === "number") {
      if (q.commonMistakes?.some((m) => Math.abs(m.answer - q.correct) < 1e-9))
        issue("a common mistake equals the answer");
      return;
    }
    const { options, correct } = q;
    if (
      q.optionNotes &&
      (q.optionNotes.length !== options.length ||
        q.optionNotes.some((note, i) => (correct.includes(i) ? note !== null : note === null)))
    ) {
      issue("optionNotes needs one note per wrong option and null for each correct one");
    }
    if (new Set(options).size !== options.length) issue("duplicate options");
    if (new Set(correct).size !== correct.length || correct.some((i) => i >= options.length))
      issue("correct out of range");
    if (q.type === "single" && correct.length !== 1) issue("single needs exactly one correct option");
    if (q.type === "multi" && (options.length < 3 || correct.length < 2)) issue("multi needs 3–6 options, 2+ correct");
    if (q.type === "truefalse" && (options.join() !== "True,False" || correct.length !== 1)) {
      issue("truefalse needs options True, False and one correct");
    }
  });

export const writtenPartSchema = z
  .object({
    id,
    type: z.literal("written"),
    marks: z.number().int().min(1).max(20),
    prompt: text,
    modelAnswer: text,
    markingGuide: z.array(z.object({ point: text, marks: z.number().int().min(1) })).min(1),
  })
  .refine((p) => p.markingGuide.reduce((sum, g) => sum + g.marks, 0) === p.marks, {
    message: "marking guide must add up to the part's marks",
  });

/** FEAT-13: prepare a statement in a pro forma — one figure per line, each line with its marks. */
export const statementPartSchema = z
  .object({
    id,
    type: z.literal("proforma"),
    marks: z.number().int().min(1).max(20),
    prompt: text,
    explanation: text,
    statements: z
      .array(
        z.object({
          title: text,
          lines: z
            .array(z.object({ label: text, answer: z.number().finite(), marks: z.number().int().min(0).max(10) }))
            .min(1),
        }),
      )
      .min(1),
  })
  .refine((p) => p.statements.flatMap((s) => s.lines).reduce((sum, l) => sum + l.marks, 0) === p.marks, {
    message: "the lines' marks must add up to the part's marks",
  });

const sectionAQuestionSchema = objectiveQuestionSchema.and(z.object({ area: z.string() }));

export const caseSchema = z.object({
  id,
  area: z.string(),
  title: text,
  scenario: text,
  parts: z.array(z.union([objectiveQuestionSchema, writtenPartSchema, statementPartSchema])).min(1),
});

export const mockFileSchema = z.object({
  id,
  title: text,
  durationMinutes: z.number().int(),
  passPercent: z.number().int().min(1).max(100),
  sectionA: z.array(sectionAQuestionSchema),
  sectionB: z.array(caseSchema),
  sectionC: z.array(caseSchema).optional(),
});

export type ObjectiveQuestion = z.infer<typeof objectiveQuestionSchema>;
export type WrittenPart = z.infer<typeof writtenPartSchema>;
export type StatementPart = z.infer<typeof statementPartSchema>;
export type BankCase = z.infer<typeof caseSchema>;
export type MockFile = z.infer<typeof mockFileSchema>;
export type BankPart = BankCase["parts"][number];

const marksOf = (parts: readonly { marks: number }[]): number => parts.reduce((sum, p) => sum + p.marks, 0);

/** Checks the exam-format rules of one paper on a file that already matches `mockFileSchema`. */
export function formatErrors(paper: Paper, mock: MockFile): string[] {
  const rules = PAPERS[paper];
  const errors: string[] = [];
  const areas = Object.keys(rules.areas);
  const where = mock.id;
  if (!mock.id.startsWith(`${paper}-`)) errors.push(`${where}: id must start with ${paper}-`);
  if (mock.durationMinutes !== rules.durationMinutes)
    errors.push(`${where}: duration must be ${rules.durationMinutes}`);
  if (mock.sectionA.length !== rules.sectionA) errors.push(`${where}: section A needs ${rules.sectionA} questions`);
  mock.sectionA.forEach((q) => {
    if (q.marks !== 2) errors.push(`${q.id}: section A questions are worth 2 marks`);
    if (!areas.includes(q.area)) errors.push(`${q.id}: unknown area ${q.area}`);
    if (!q.id.startsWith(`${mock.id}-A`)) errors.push(`${q.id}: id must start with ${mock.id}-A`);
  });
  const checkSection = (
    name: "B" | "C",
    cases: BankCase[] | undefined,
    rule: {
      cases: number;
      marks: number;
      areas: readonly string[] | null;
      parts: { count: number; marks: number } | null;
    } | null,
  ): void => {
    if (!rule) {
      if (cases && cases.length > 0) errors.push(`${where}: ${paper} has no section ${name}`);
      return;
    }
    const list = cases ?? [];
    if (list.length !== rule.cases) errors.push(`${where}: section ${name} needs ${rule.cases} cases`);
    if (rule.areas && [...list.map((c) => c.area)].sort().join() !== [...rule.areas].sort().join()) {
      errors.push(`${where}: section ${name} cases must cover areas ${rule.areas.join(", ")}`);
    }
    list.forEach((c) => {
      if (!areas.includes(c.area)) errors.push(`${c.id}: unknown area ${c.area}`);
      if (marksOf(c.parts) !== rule.marks) errors.push(`${c.id}: parts must add up to ${rule.marks} marks`);
      if (rule.parts && (c.parts.length !== rule.parts.count || c.parts.some((p) => p.marks !== rule.parts?.marks))) {
        errors.push(`${c.id}: needs ${rule.parts.count} parts of ${rule.parts.marks} marks`);
      }
      if (!c.id.startsWith(`${mock.id}-${name}`)) errors.push(`${c.id}: id must start with ${mock.id}-${name}`);
      c.parts.forEach((p) => {
        if (!p.id.startsWith(`${c.id}-`)) errors.push(`${p.id}: part id must start with ${c.id}-`);
        if (p.type === "written" && name !== "C") errors.push(`${p.id}: written parts belong in section C`);
      });
    });
  };
  checkSection("B", mock.sectionB, rules.sectionB);
  checkSection("C", mock.sectionC, rules.sectionC);
  const total =
    marksOf(mock.sectionA) + [...mock.sectionB, ...(mock.sectionC ?? [])].reduce((s, c) => s + marksOf(c.parts), 0);
  if (total !== 100) errors.push(`${where}: total is ${total} marks, not 100`);
  return errors;
}

/**
 * Validates every file of a paper: shape, exam format and ids unique across all files.
 * Returns the parsed mocks, or the list of problems (file name first) — never a partial bank.
 */
export function validateBank(
  paper: Paper,
  files: { name: string; content: unknown }[],
): { mocks: MockFile[]; errors: string[] } {
  const errors: string[] = [];
  const mocks: MockFile[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const parsed = mockFileSchema.safeParse(file.content);
    if (!parsed.success) {
      parsed.error.issues.forEach((i) => errors.push(`${file.name}: ${i.path.join(".")}: ${i.message}`));
      continue;
    }
    const mock = parsed.data;
    formatErrors(paper, mock).forEach((e) => errors.push(`${file.name}: ${e}`));
    const ids = [
      mock.id,
      ...mock.sectionA.map((q) => q.id),
      ...[...mock.sectionB, ...(mock.sectionC ?? [])].flatMap((c) => [c.id, ...c.parts.map((p) => p.id)]),
    ];
    ids.forEach((value) => {
      if (seen.has(value)) errors.push(`${file.name}: duplicate id ${value}`);
      seen.add(value);
    });
    mocks.push(mock);
  }
  return errors.length > 0 ? { mocks: [], errors } : { mocks, errors };
}

/** Maps a data-file question to the stored form: Prisma type, options with `isCorrect`, number answer. */
export function toStoredParts(q: ObjectiveQuestion | WrittenPart | StatementPart): {
  type: "SINGLE" | "MULTIPLE" | "NUMBER" | "TRUE_FALSE" | "WRITTEN" | "PROFORMA";
  options: { text: string; isCorrect: boolean; position: number; note: string | null }[];
  numberAnswer: string | null;
  commonMistakes: { answer: number; note: string }[] | null;
} {
  if (q.type === "written") return { type: "WRITTEN", options: [], numberAnswer: null, commonMistakes: null };
  if (q.type === "proforma") return { type: "PROFORMA", options: [], numberAnswer: null, commonMistakes: null };
  if (q.type === "number") {
    return { type: "NUMBER", options: [], numberAnswer: String(q.correct), commonMistakes: q.commonMistakes ?? null };
  }
  const type = q.type === "single" ? "SINGLE" : q.type === "multi" ? "MULTIPLE" : "TRUE_FALSE";
  const options = q.options.map((optionText, index) => ({
    text: optionText,
    isCorrect: q.correct.includes(index),
    position: index + 1,
    note: q.optionNotes?.[index] ?? null,
  }));
  return { type, options, numberAnswer: null, commonMistakes: null };
}

// ---------- lessons (FEAT-08) ----------

export const LESSON_LOCALES = ["uz", "ru", "en"] as const;
export type LessonLocale = (typeof LESSON_LOCALES)[number];
export type LessonFile = { area: string; locale: LessonLocale; body: string };

const MIN_LESSON_LENGTH = 400;

/** The heading levels of a Markdown text in order, e.g. ["#", "##", "##", "###"] (code fences ignored). */
export function headingOutline(markdown: string): string[] {
  let inFence = false;
  return markdown.split("\n").flatMap((line) => {
    if (line.trimStart().startsWith("```")) inFence = !inFence;
    const match = inFence ? null : /^(#{1,6})\s+\S/.exec(line);
    return match?.[1] ? [match[1]] : [];
  });
}

/**
 * Every area of the paper needs a lesson in every language; the three languages of one area share the same heading
 * structure (so they stay translations of each other); lessons are Markdown without raw HTML.
 */
export function lessonErrors(paper: Paper, lessons: LessonFile[]): string[] {
  // FEAT-12: topic lessons (key "FA-CH04") are optional, but each one present needs all languages.
  const topicKeys = [...new Set(lessons.map((l) => l.area).filter((key) => key.includes("-")))];
  const errors: string[] = [];
  for (const area of [...Object.keys(PAPERS[paper].areas), ...topicKeys]) {
    const outlines = new Map<string, string>();
    for (const locale of LESSON_LOCALES) {
      const file = area.includes("-") ? `topics/${area}` : area;
      const where = `${PAPERS[paper].folder}/lessons/${file}.${locale}.md`;
      const lesson = lessons.find((l) => l.area === area && l.locale === locale);
      if (!lesson) {
        errors.push(`${where}: missing`);
        continue;
      }
      if (lesson.body.trim().length < MIN_LESSON_LENGTH) errors.push(`${where}: too short`);
      if (/<[a-z][\s\S]*?>/i.test(lesson.body)) errors.push(`${where}: raw HTML is not allowed`);
      if (!lesson.body.trimStart().startsWith("# ")) errors.push(`${where}: must start with a "# " title`);
      outlines.set(locale, headingOutline(lesson.body).join(" "));
    }
    if (new Set(outlines.values()).size > 1) {
      errors.push(`${PAPERS[paper].folder}/lessons/${area}: the languages have different heading structures`);
    }
  }
  return errors;
}

// ---------- section tests (FEAT-09) ----------

export const SECTION_TEST = { questions: 25, durationMinutes: 45, passPercent: 50 } as const;

/**
 * The section test of a group of areas: Section A questions of those areas, taken in turn from each area (so every
 * area is covered), in file order — deterministic, so re-seeding keeps the same test.
 */
export function pickSectionTestQuestions(
  mocks: MockFile[],
  areas: readonly string[],
  count: number = SECTION_TEST.questions,
): string[] {
  const byArea = areas.map((area) => mocks.flatMap((m) => m.sectionA.filter((q) => q.area === area).map((q) => q.id)));
  const picked: string[] = [];
  for (let round = 0; picked.length < count && byArea.some((list) => round < list.length); round += 1) {
    for (const list of byArea) {
      const id = list[round];
      if (id && picked.length < count) picked.push(id);
    }
  }
  return picked;
}

/** "FA section test 1: A–C" */
export function sectionTestTitle(paper: Paper, index: number, areas: readonly string[]): string {
  const range = areas.length > 1 ? `${areas[0]}–${areas[areas.length - 1]}` : (areas[0] ?? "");
  return `${paper} section test ${index + 1}: ${range}`;
}

/** FEAT-10 completeness: every choice question of the bank carries its option notes. */
export function missingOptionNotes(mocks: MockFile[]): string[] {
  return mocks.flatMap((m) =>
    [...m.sectionA, ...[...m.sectionB, ...(m.sectionC ?? [])].flatMap((c) => c.parts)].flatMap((q) =>
      q.type !== "number" && q.type !== "written" && q.type !== "proforma" && !q.optionNotes ? [q.id] : [],
    ),
  );
}

// ---------- content translations (FEAT-11) ----------

export const CONTENT_LOCALES = ["ru", "uz"] as const;
export type ContentLocale = (typeof CONTENT_LOCALES)[number];

const translatedText = z.string().trim().min(1);

export const questionTranslationSchema = z.object({
  prompt: translatedText,
  options: z.array(translatedText).optional(),
  explanation: translatedText.optional(),
  optionNotes: z.array(translatedText.nullable()).optional(),
  commonMistakes: z.array(translatedText).optional(),
  modelAnswer: translatedText.optional(),
  markingGuide: z.array(translatedText).optional(),
  /** FEAT-13: translated statement titles and line labels, in order. */
  statements: z.object({ titles: z.array(translatedText), labels: z.array(translatedText) }).optional(),
});

export const mockTranslationSchema = z.object({
  questions: z.record(z.string(), questionTranslationSchema),
  cases: z.record(z.string(), z.object({ title: translatedText, scenario: translatedText })).default({}),
});

export type QuestionTranslationData = z.infer<typeof questionTranslationSchema>;
export type MockTranslation = z.infer<typeof mockTranslationSchema>;

/** The numbers in a text, normalised ("$36,000" → "36000"), sorted — a translation must keep the same numbers. */
export function numbersIn(text: string | null | undefined): string[] {
  const matches = (text ?? "").match(/\d[\d,]*(?:\.\d+)?/g) ?? [];
  return matches.map((n) => n.replace(/,(?=\d{3}\b)/g, "").replace(/,$/, "")).sort();
}

const sameNumbers = (a: string | null | undefined, b: string | null | undefined): boolean =>
  numbersIn(a).join(" ") === numbersIn(b).join(" ");

/** Checks one locale's translation of a mock against the English file: every item present, same shape, same numbers. */
export function translationErrors(mock: MockFile, raw: unknown, locale: ContentLocale): string[] {
  const parsed = mockTranslationSchema.safeParse(raw);
  if (!parsed.success) return parsed.error.issues.map((i) => `${mock.id}.${locale}: ${i.path.join(".")}: ${i.message}`);
  const t = parsed.data;
  const errors: string[] = [];
  const where = (id: string, field: string): string => `${id}.${locale}.${field}`;
  const parts = [...mock.sectionA, ...[...mock.sectionB, ...(mock.sectionC ?? [])].flatMap((c) => c.parts)];
  for (const q of parts) {
    const tq = t.questions[q.id];
    if (!tq) {
      errors.push(`${q.id}.${locale}: missing`);
      continue;
    }
    if (!sameNumbers(q.prompt, tq.prompt)) errors.push(`${where(q.id, "prompt")}: numbers differ`);
    if (q.type === "written") {
      if (!tq.modelAnswer || !sameNumbers(q.modelAnswer, tq.modelAnswer))
        errors.push(`${where(q.id, "modelAnswer")}: missing or numbers differ`);
      if (tq.markingGuide?.length !== q.markingGuide.length)
        errors.push(`${where(q.id, "markingGuide")}: needs ${q.markingGuide.length} points`);
      continue;
    }
    if (!tq.explanation || !sameNumbers(q.explanation, tq.explanation))
      errors.push(`${where(q.id, "explanation")}: missing or numbers differ`);
    if (q.type === "proforma") {
      const labels = q.statements.flatMap((s) => s.lines.map((l) => l.label));
      if (tq.statements?.titles.length !== q.statements.length || tq.statements.labels.length !== labels.length)
        errors.push(`${where(q.id, "statements")}: needs ${q.statements.length} titles and ${labels.length} labels`);
      continue;
    }
    if (q.type === "number") {
      if ((q.commonMistakes?.length ?? 0) !== (tq.commonMistakes?.length ?? 0))
        errors.push(`${where(q.id, "commonMistakes")}: count differs`);
      continue;
    }
    // True/False options stay "True" / "False" (translated by the interface); other options need a translation.
    if (q.type !== "truefalse") {
      if (tq.options?.length !== q.options.length) errors.push(`${where(q.id, "options")}: needs ${q.options.length}`);
      else
        q.options.forEach((o, i) => {
          if (!sameNumbers(o, tq.options?.[i])) errors.push(`${where(q.id, `options.${i}`)}: numbers differ`);
        });
    }
    if (
      q.optionNotes &&
      tq.optionNotes?.map((n) => n === null).join() !== q.optionNotes.map((n) => n === null).join()
    ) {
      errors.push(`${where(q.id, "optionNotes")}: must match the English notes (null for correct options)`);
    }
  }
  for (const c of [...mock.sectionB, ...(mock.sectionC ?? [])]) {
    const tc = t.cases[c.id];
    if (!tc) errors.push(`${c.id}.${locale}: case missing`);
    else if (!sameNumbers(c.scenario, tc.scenario)) errors.push(`${c.id}.${locale}.scenario: numbers differ`);
  }
  return errors;
}

/** Seeded titles in the interface languages: course and module titles come from `PAPERS`, exam titles from patterns. */
export const TITLE_I18N = {
  course: {
    FA: { ru: "FA — Финансовый учёт", uz: "FA — Moliyaviy buxgalteriya" },
    FR: { ru: "FR — Финансовая отчётность", uz: "FR — Moliyaviy hisobot" },
  },
  areas: {
    FA: {
      A: { ru: "A. Контекст и цель финансовой отчётности", uz: "A. Moliyaviy hisobotning mazmuni va maqsadi" },
      B: {
        ru: "B. Качественные характеристики финансовой информации",
        uz: "B. Moliyaviy ma’lumotning sifat xususiyatlari",
      },
      C: { ru: "C. Двойная запись и учётные системы", uz: "C. Ikki yoqlama yozuv va buxgalteriya tizimlari" },
      D: { ru: "D. Учёт операций и событий", uz: "D. Operatsiya va voqealarni hisobga olish" },
      E: { ru: "E. Подготовка пробного баланса", uz: "E. Sinov balansini tayyorlash" },
      F: { ru: "F. Подготовка основных форм отчётности", uz: "F. Asosiy moliyaviy hisobotlarni tayyorlash" },
      G: {
        ru: "G. Подготовка простой консолидированной отчётности",
        uz: "G. Oddiy konsolidatsiyalangan hisobotni tayyorlash",
      },
      H: { ru: "H. Анализ финансовой отчётности", uz: "H. Moliyaviy hisobotni tahlil qilish" },
    },
    FR: {
      A: {
        ru: "A. Концептуальная и регулятивная основа финансовой отчётности",
        uz: "A. Moliyaviy hisobotning konseptual va me’yoriy asoslari",
      },
      B: { ru: "B. Учёт операций в финансовой отчётности", uz: "B. Moliyaviy hisobotda operatsiyalarni hisobga olish" },
      C: {
        ru: "C. Анализ и интерпретация отчётности организаций и групп",
        uz: "C. Korxonalar va guruhlar hisobotini tahlil qilish",
      },
      D: { ru: "D. Подготовка финансовой отчётности", uz: "D. Moliyaviy hisobotni tayyorlash" },
    },
  },
} as const;

/** "FA mock 3" → { ru: "FA пробный экзамен 3", uz: "FA sinov imtihoni 3" }; section tests likewise. */
export function examTitleI18n(
  paper: Paper,
  kind: "MOCK" | "SECTION_TEST",
  number: number,
  range = "",
): Record<ContentLocale, string> {
  return kind === "MOCK"
    ? { ru: `${paper} пробный экзамен ${number}`, uz: `${paper} sinov imtihoni ${number}` }
    : { ru: `${paper} промежуточный экзамен ${number}: ${range}`, uz: `${paper} oraliq imtihoni ${number}: ${range}` };
}

// ---------- topics, topic tests and part tests (FEAT-12) ----------

const topicSchema = z.object({
  id: z.string().regex(/^[A-Z]{2}-CH\d{2}$/),
  title: text,
  titleI18n: z.object({ ru: text, uz: text }),
  /** The area(s) whose lesson is shown in this topic, e.g. "D" or "AB". */
  lesson: z.string().regex(/^[A-Z]+$/),
});

/** prisma/data/<paper>/topics.json: the class schedule (parts → topics) and the topic of every question and case. */
export const topicPlanSchema = z.object({
  parts: z.array(z.object({ number: z.number().int().min(1), topics: z.array(topicSchema).min(1) })).min(1),
  assign: z.record(z.string(), z.string()),
});
export type TopicPlan = z.infer<typeof topicPlanSchema>;
export type Topic = z.infer<typeof topicSchema> & { part: number };

export const TOPIC_TEST = { questions: 10, durationMinutes: 1440, passPercent: 50 } as const;
/**
 * Part test in the real FA format (developer, 2026-12-14, after the specimen): 35 Section A questions and up to 2
 * Section B cases from the part's topics, 2 hours, pass 50%. Only parts 3–4 have cases (financial statements,
 * consolidation), so parts 1–2 are Section A only.
 */
export const PART_TEST = { sectionA: 35, cases: 2, durationMinutes: 120, passPercent: 50 } as const;

export const topicsOf = (plan: TopicPlan): Topic[] =>
  plan.parts.flatMap((p) => p.topics.map((t) => ({ ...t, part: p.number })));

/** Every question and case of the bank (mocks + extra topic questions) belongs to exactly one known topic. */
export function topicPlanErrors(plan: TopicPlan, mocks: MockFile[]): string[] {
  const errors: string[] = [];
  const topics = topicsOf(plan);
  const known = new Set(topics.map((t) => t.id));
  if (known.size !== topics.length) errors.push("topics: duplicate topic id");
  const ids = new Set<string>();
  for (const m of mocks) {
    for (const q of m.sectionA) ids.add(q.id);
    for (const c of [...m.sectionB, ...(m.sectionC ?? [])]) ids.add(c.id);
  }
  for (const id of ids) {
    const topic = plan.assign[id];
    if (!topic) errors.push(`${id}: no topic`);
    else if (!known.has(topic)) errors.push(`${id}: unknown topic ${topic}`);
  }
  for (const id of Object.keys(plan.assign)) if (!ids.has(id)) errors.push(`${id}: assigned but not in the bank`);
  for (const t of topics) {
    const count = topicQuestionIds(plan, mocks, t.id).length;
    if (count < TOPIC_TEST.questions)
      errors.push(`${t.id}: only ${count} Section A questions (needs ${TOPIC_TEST.questions})`);
  }
  return errors;
}

/** The topic's Section A questions in file order (mocks first, extra questions last). */
export function topicQuestionIds(plan: TopicPlan, mocks: MockFile[], topicId: string): string[] {
  return mocks.flatMap((m) => m.sectionA.filter((q) => plan.assign[q.id] === topicId).map((q) => q.id));
}

/** Topic test: the topic's first questions — deterministic, so re-seeding keeps the test. */
export function pickTopicTestQuestions(plan: TopicPlan, mocks: MockFile[], topicId: string): string[] {
  return topicQuestionIds(plan, mocks, topicId).slice(0, TOPIC_TEST.questions);
}

/**
 * Part test: 35 Section A questions taken in turn from each topic of the part, starting from the end of each topic's
 * list (so they overlap little with the topic tests), and up to 2 Section B cases — the first case of each topic,
 * from different topics where possible.
 */
export function pickPartTestQuestions(
  plan: TopicPlan,
  mocks: MockFile[],
  part: number,
): { caseIds: string[]; caseParts: string[]; sectionA: string[] } {
  const topics = topicsOf(plan).filter((t) => t.part === part);
  const inPart = new Set(topics.map((t) => t.id));
  const partCases = mocks.flatMap((m) => m.sectionB).filter((c) => inPart.has(plan.assign[c.id] ?? ""));
  const firstOfTopic = partCases.filter(
    (c, i) => partCases.findIndex((other) => plan.assign[other.id] === plan.assign[c.id]) === i,
  );
  const cases = [...firstOfTopic, ...partCases.filter((c) => !firstOfTopic.includes(c))].slice(0, PART_TEST.cases);
  const caseParts = cases.flatMap((c) => c.parts.map((p) => p.id));
  const lists = topics.map((t) => [...topicQuestionIds(plan, mocks, t.id)].reverse());
  const sectionA: string[] = [];
  const count = PART_TEST.sectionA;
  for (let round = 0; sectionA.length < count && lists.some((l) => round < l.length); round += 1) {
    for (const list of lists) {
      const id = list[round];
      if (id && sectionA.length < count) sectionA.push(id);
    }
  }
  return { caseIds: cases.map((c) => c.id), caseParts, sectionA };
}

export const topicTestTitle = (
  topic: Pick<Topic, "title" | "titleI18n">,
): { title: string } & {
  titleI18n: Record<ContentLocale, string>;
} => ({
  title: `Test: ${topic.title}`,
  titleI18n: { ru: `Тест: ${topic.titleI18n.ru}`, uz: `Test: ${topic.titleI18n.uz}` },
});

export const partTestTitle = (
  paper: Paper,
  part: number,
): { title: string; titleI18n: Record<ContentLocale, string> } => ({
  title: `${paper} part ${part} test`,
  titleI18n: { ru: `${paper}: тест ${part}-й части`, uz: `${paper}: ${part}-qism testi` },
});
