import "server-only";
import ExcelJS from "exceljs";
import { Readable } from "node:stream";
import { readableCourse } from "@/lib/access";
import { db } from "@/lib/db";
import { inLocale, localizeQuestion, translationOf } from "@/lib/content-locale";
import { markAnswer } from "@/lib/marking";
import { bilingualMistakes } from "@/lib/mistakes";
import {
  DB_TO_TYPE,
  IMPORT_COLUMNS,
  parseImportRows,
  toStoredQuestion,
  type AnswerFeedback,
  type AnswerInput,
  type ImportPreview,
  type PracticeQuestion,
  type QuestionInput,
  pageWindow,
  QUESTIONS_PAGE_SIZE,
  type QuestionPage,
} from "@/features/practice/schema";

/** A module or question that does not exist or belongs to someone else (shown as 404). */
export class NotFoundError extends Error {
  constructor() {
    super("Not found");
    this.name = "NotFoundError";
  }
}

/** An uploaded file that cannot be read or breaks the import rules (shown inline). */
export class ImportFileError extends Error {
  constructor(public readonly key: string) {
    super(key);
    this.name = "ImportFileError";
  }
}

async function assertModuleOwner(userId: string, moduleId: string): Promise<void> {
  const owned = await db.module.count({ where: { id: moduleId, course: { userId } } });
  if (owned === 0) throw new NotFoundError();
}

/** FEAT-14: practice works on the user's own modules and on the shared bank. */
async function assertModuleReadable(userId: string, moduleId: string): Promise<void> {
  const readable = await db.module.count({ where: { id: moduleId, course: readableCourse(userId) } });
  if (readable === 0) throw new NotFoundError();
}

async function readableQuestion(userId: string, questionId: string): Promise<void> {
  const readable = await db.question.count({ where: { id: questionId, module: { course: readableCourse(userId) } } });
  if (readable === 0) throw new NotFoundError();
}

async function ownedQuestion(userId: string, questionId: string): Promise<{ id: string; moduleId: string }> {
  const question = await db.question.findFirst({
    where: { id: questionId, module: { course: { userId } } },
    select: { id: true, moduleId: true },
  });
  if (!question) throw new NotFoundError();
  return question;
}

/** One page (50) of the module's questions, in order. */
export async function listQuestions(
  userId: string,
  moduleId: string,
  rawPage?: string | string[],
): Promise<QuestionPage> {
  await assertModuleOwner(userId, moduleId);
  const total = await db.question.count({ where: { moduleId } });
  const { page, pageCount, offset } = pageWindow(rawPage, total);
  const questions = await db.question.findMany({
    where: { moduleId },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    skip: offset,
    take: QUESTIONS_PAGE_SIZE,
    select: {
      id: true,
      type: true,
      prompt: true,
      _count: { select: { options: true } },
      case: { select: { title: true } },
    },
  });
  const rows = questions.map((q) => ({
    id: q.id,
    type: q.type,
    prompt: q.prompt,
    optionCount: q._count.options,
    caseTitle: q.case?.title ?? null,
  }));
  return { rows, total, page, pageCount, offset };
}

/** Form values for editing; null for question types the form cannot edit (WRITTEN, case parts). */
export async function getQuestionForEdit(userId: string, questionId: string): Promise<QuestionInput | null> {
  await ownedQuestion(userId, questionId);
  const q = await db.question.findUniqueOrThrow({
    where: { id: questionId },
    select: {
      type: true,
      prompt: true,
      explanation: true,
      numberAnswer: true,
      caseId: true,
      options: { orderBy: { position: "asc" }, select: { text: true, isCorrect: true } },
    },
  });
  const type = DB_TO_TYPE[q.type];
  if (!type || q.caseId) return null;
  return {
    type,
    prompt: q.prompt,
    options: type === "truefalse" ? [] : q.options.map((o) => o.text),
    correct: q.options.flatMap((o, i) => (o.isCorrect ? [i] : [])),
    numberAnswer: q.numberAnswer?.toString() ?? "",
    explanation: q.explanation ?? "",
  };
}

async function nextPosition(moduleId: string, count = 1): Promise<number[]> {
  const last = await db.question.aggregate({ where: { moduleId }, _max: { position: true } });
  const start = (last._max.position ?? 0) + 1;
  return Array.from({ length: count }, (_, i) => start + i);
}

function questionData(input: QuestionInput) {
  const stored = toStoredQuestion(input);
  return {
    type: stored.type,
    prompt: stored.prompt,
    explanation: stored.explanation,
    numberAnswer: stored.numberAnswer,
    options: { create: stored.options },
  };
}

export async function createQuestion(userId: string, moduleId: string, input: QuestionInput): Promise<{ id: string }> {
  await assertModuleOwner(userId, moduleId);
  const [position] = await nextPosition(moduleId);
  return db.question.create({ data: { ...questionData(input), moduleId, position }, select: { id: true } });
}

/** Replaces the question's content and options in one transaction. */
export async function updateQuestion(
  userId: string,
  questionId: string,
  input: QuestionInput,
): Promise<{ moduleId: string }> {
  const question = await ownedQuestion(userId, questionId);
  await db.$transaction([
    db.questionOption.deleteMany({ where: { questionId } }),
    db.question.update({ where: { id: questionId }, data: questionData(input) }),
  ]);
  return { moduleId: question.moduleId };
}

export async function deleteQuestion(userId: string, questionId: string): Promise<{ moduleId: string }> {
  const question = await ownedQuestion(userId, questionId);
  await db.question.delete({ where: { id: questionId } });
  return { moduleId: question.moduleId };
}

/** FEAT-12 follow-up (developer, 2026-12-12): one practice round is at most 10 questions. */
export const PRACTICE_ROUND = 10;

/**
 * Rank for the next round: last answered wrong first (repeat the mistakes), then never answered, then last answered
 * right; ties keep the module order. So each round brings back the mistakes and then new questions.
 */
const roundRank = (last: { isCorrect: boolean } | undefined): number => (!last ? 1 : last.isCorrect ? 2 : 0);

/**
 * One practice round of the module without answers (at most `PRACTICE_ROUND`). WRITTEN parts are self-marked in mock
 * exams only.
 */
export async function getPracticeQuestions(
  userId: string,
  moduleId: string,
  locale: string = "en",
): Promise<PracticeQuestion[]> {
  await assertModuleReadable(userId, moduleId);
  const questions = await db.question.findMany({
    where: { moduleId, type: { notIn: ["WRITTEN", "PROFORMA"] } },
    orderBy: [{ position: "asc" }],
    select: {
      id: true,
      type: true,
      prompt: true,
      attempts: { where: { userId }, orderBy: { createdAt: "desc" }, take: 1, select: { isCorrect: true } },
      translations: { ...inLocale(locale), select: { prompt: true } },
      options: {
        orderBy: { position: "asc" },
        select: { id: true, text: true, translations: { ...inLocale(locale), select: { text: true } } },
      },
      case: {
        select: {
          title: true,
          scenario: true,
          translations: { ...inLocale(locale), select: { title: true, scenario: true } },
        },
      },
    },
  });
  return questions
    .map((q, index) => ({ q, index, rank: roundRank(q.attempts[0]) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, PRACTICE_ROUND)
    .map(({ q }) => ({ id: q.id, type: q.type, ...localizeQuestion(q) }));
}

export async function countPracticeQuestions(userId: string, moduleId: string): Promise<number> {
  return db.question.count({
    where: { moduleId, type: { notIn: ["WRITTEN", "PROFORMA"] }, module: { course: readableCourse(userId) } },
  });
}

/** Marks the answer on the server, saves the attempt and returns the feedback (answers revealed only now). */
export async function answerQuestion(
  userId: string,
  questionId: string,
  answer: AnswerInput,
  locale: string = "en",
): Promise<AnswerFeedback> {
  await readableQuestion(userId, questionId);
  const q = await db.question.findUniqueOrThrow({
    where: { id: questionId },
    select: {
      type: true,
      numberAnswer: true,
      explanation: true,
      commonMistakes: true,
      translations: { ...inLocale(locale), select: { explanation: true, commonMistakes: true } },
      options: {
        select: {
          id: true,
          isCorrect: true,
          note: true,
          translations: { ...inLocale(locale), select: { note: true } },
        },
      },
    },
  });
  if (q.type === "WRITTEN" || q.type === "PROFORMA") throw new NotFoundError();
  const known = new Set(q.options.map((o) => o.id));
  const optionIds = [...new Set(answer.optionIds)].filter((id) => known.has(id));
  const correctOptionIds = q.options.filter((o) => o.isCorrect).map((o) => o.id);
  const numberAnswer = q.numberAnswer?.toString() ?? null;
  const isCorrect = markAnswer({ type: q.type, correctOptionIds, numberAnswer }, { optionIds, number: answer.number });
  const typed = q.type === "NUMBER" ? (answer.number?.replace(/[\s,$]/g, "") ?? null) : null;
  await db.practiceAttempt.create({
    data: {
      userId,
      questionId,
      selectedOptionIds: optionIds,
      numberAnswer: typed !== null && /^-?\d+(\.\d+)?$/.test(typed) ? typed : null,
      isCorrect,
    },
  });
  // FEAT-11: the explanation and mistake notes in English, each with its translation in the interface language.
  const mistakes = isCorrect ? [] : bilingualMistakes(q, { optionIds, number: answer.number });
  const explanationTr = translationOf(q.explanation, q.translations[0]?.explanation);
  return { isCorrect, correctOptionIds, numberAnswer, explanation: q.explanation, explanationTr, mistakes };
}

function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if ("richText" in value) return value.richText.map((part) => part.text).join("");
    if ("result" in value) return String(value.result ?? "");
    if ("text" in value) return String(value.text);
    if (value instanceof Date) return value.toISOString();
  }
  return String(value);
}

/** Reads the first sheet of an .xlsx or .csv file into rows of text cells. */
async function readTable(fileName: string, bytes: Buffer): Promise<string[][]> {
  const workbook = new ExcelJS.Workbook();
  try {
    const sheet = fileName.toLowerCase().endsWith(".csv")
      ? await workbook.csv.read(Readable.from(bytes))
      : (await workbook.xlsx.load(new Uint8Array(bytes).buffer), workbook.worksheets[0]);
    if (!sheet) throw new ImportFileError("unreadable");
    const table: string[][] = [];
    sheet.eachRow({ includeEmpty: true }, (row) => {
      const values = Array.isArray(row.values) ? row.values.slice(1) : [];
      table.push(values.map((value) => cellText(value as ExcelJS.CellValue)));
    });
    return table;
  } catch (error) {
    if (error instanceof ImportFileError) throw error;
    throw new ImportFileError("unreadable");
  }
}

async function parseFile(fileName: string, bytes: Buffer) {
  const { rows, fileError } = parseImportRows(await readTable(fileName, bytes));
  if (fileError) throw new ImportFileError(fileError);
  return rows;
}

export async function previewImport(
  userId: string,
  moduleId: string,
  fileName: string,
  bytes: Buffer,
): Promise<ImportPreview> {
  await assertModuleOwner(userId, moduleId);
  const rows = await parseFile(fileName, bytes);
  const errorCount = rows.filter((r) => r.errors.length > 0).length;
  return {
    rows: rows.map(({ row, prompt, type, errors }) => ({ row, prompt, type, errors })),
    validCount: rows.length - errorCount,
    errorCount,
  };
}

/** Saves every row in one transaction, or nothing if any row is invalid. */
export async function confirmImport(
  userId: string,
  moduleId: string,
  fileName: string,
  bytes: Buffer,
): Promise<{ count: number }> {
  await assertModuleOwner(userId, moduleId);
  const rows = await parseFile(fileName, bytes);
  const inputs = rows.map((r) => r.input);
  if (inputs.some((input) => input === null)) throw new ImportFileError("rowsInvalid");
  const valid = inputs.filter((input): input is QuestionInput => input !== null);
  await db.$transaction(async (tx) => {
    const last = await tx.question.aggregate({ where: { moduleId }, _max: { position: true } });
    const start = (last._max.position ?? 0) + 1;
    for (const [i, input] of valid.entries()) {
      await tx.question.create({ data: { ...questionData(input), moduleId, position: start + i } });
    }
  });
  return { count: valid.length };
}

/** The .xlsx template with the expected headers and one example row per question type. */
export async function buildImportTemplate(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("questions");
  sheet.addRow([...IMPORT_COLUMNS]);
  sheet.addRow([
    "single",
    "Under IAS 2, inventory is measured at:",
    "Cost",
    "NRV",
    "The lower of cost and NRV",
    "",
    "",
    "",
    "C",
    "IAS 2: lower of cost and NRV.",
  ]);
  sheet.addRow([
    "multiple",
    "Which TWO are current liabilities?",
    "Trade payables",
    "10-year loan",
    "Accrued expenses",
    "Inventory",
    "",
    "",
    "A,C",
    "Due within 12 months.",
  ]);
  sheet.addRow([
    "number",
    "Cost $20,000, residual $2,000, life 4 years. Annual straight-line charge in $?",
    "",
    "",
    "",
    "",
    "",
    "",
    "4500",
    "(20,000 - 2,000) / 4 = 4,500",
  ]);
  sheet.addRow([
    "truefalse",
    "Depreciation sets aside cash to replace the asset.",
    "",
    "",
    "",
    "",
    "",
    "",
    "false",
    "No cash moves.",
  ]);
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((column) => {
    column.width = 22;
  });
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
