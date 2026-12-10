import { z } from "zod";
import type { Bilingual, ContentText } from "@/lib/content-locale";
import { parseNumberAnswer, type MarkableType } from "@/lib/marking";

/** Question types the owner can create (WRITTEN parts only come from the FR data files). */
export const editableTypes = ["single", "multiple", "number", "truefalse"] as const;
export type EditableType = (typeof editableTypes)[number];

export const TYPE_TO_DB: Record<EditableType, MarkableType> = {
  single: "SINGLE",
  multiple: "MULTIPLE",
  number: "NUMBER",
  truefalse: "TRUE_FALSE",
};

export const DB_TO_TYPE: Partial<Record<MarkableType, EditableType>> = {
  SINGLE: "single",
  MULTIPLE: "multiple",
  NUMBER: "number",
  TRUE_FALSE: "truefalse",
};

/**
 * One shape for the form and for import rows. `correct` holds option indexes (for true/false:
 * 0 = True, 1 = False). Messages are next-intl keys under "practice.validation".
 */
export const questionInputSchema = z
  .object({
    type: z.enum(editableTypes, { message: "typeInvalid" }),
    prompt: z.string().trim().min(1, { message: "promptRequired" }).max(5000, { message: "promptTooLong" }),
    options: z.array(z.string().trim().max(500, { message: "optionTooLong" })),
    correct: z.array(z.number().int()),
    numberAnswer: z.string(),
    explanation: z.string().trim().max(5000, { message: "explanationTooLong" }),
  })
  .superRefine((value, ctx) => {
    const issue = (message: string, path: (string | number)[]): void => {
      ctx.addIssue({ code: "custom", message, path });
    };
    const uniqueCorrect = new Set(value.correct);
    if (value.type === "number") {
      if (parseNumberAnswer(value.numberAnswer) === null) issue("numberInvalid", ["numberAnswer"]);
      return;
    }
    if (value.type === "truefalse") {
      if (value.correct.length !== 1 || !value.correct.every((i) => i === 0 || i === 1)) {
        issue("trueFalseRequired", ["correct"]);
      }
      return;
    }
    const [min, max] = value.type === "single" ? [2, 6] : [3, 6];
    if (value.options.length < min || value.options.length > max) {
      issue(value.type === "single" ? "optionsCountSingle" : "optionsCountMultiple", ["options"]);
    }
    value.options.forEach((text, index) => {
      if (text === "") issue("optionRequired", ["options", index]);
    });
    if (
      value.correct.length === 0 ||
      value.correct.some((i) => i < 0 || i >= value.options.length) ||
      uniqueCorrect.size !== value.correct.length
    ) {
      issue("correctInvalid", ["correct"]);
    } else if (value.type === "single" && value.correct.length !== 1) {
      issue("correctOne", ["correct"]);
    } else if (value.type === "multiple" && value.correct.length < 2) {
      issue("correctTwo", ["correct"]);
    }
  });

export type QuestionInput = z.infer<typeof questionInputSchema>;

/** What the database stores for a question (built from validated input). */
export type StoredQuestion = {
  type: MarkableType;
  prompt: string;
  explanation: string | null;
  numberAnswer: string | null;
  options: { text: string; isCorrect: boolean; position: number }[];
};

export const TRUE_FALSE_OPTIONS = ["True", "False"] as const;

export function toStoredQuestion(input: QuestionInput): StoredQuestion {
  const base = {
    type: TYPE_TO_DB[input.type],
    prompt: input.prompt,
    explanation: input.explanation === "" ? null : input.explanation,
  };
  if (input.type === "number") {
    return { ...base, numberAnswer: String(parseNumberAnswer(input.numberAnswer)), options: [] };
  }
  const texts = input.type === "truefalse" ? [...TRUE_FALSE_OPTIONS] : input.options;
  return {
    ...base,
    numberAnswer: null,
    options: texts.map((text, index) => ({ text, isCorrect: input.correct.includes(index), position: index + 1 })),
  };
}

export const answerSchema = z.object({
  optionIds: z.array(z.string().min(1).max(64)).max(6),
  number: z.string().max(64).nullable(),
});

export type AnswerInput = z.infer<typeof answerSchema>;

/** A question as the questions list shows it. */
export type QuestionRow = {
  id: string;
  type: MarkableType;
  prompt: string;
  optionCount: number;
  caseTitle: string | null;
};

export const QUESTIONS_PAGE_SIZE = 50;

/** One page of the questions list; `offset` keeps the numbering continuous across pages. */
export type QuestionPage = { rows: QuestionRow[]; total: number; page: number; pageCount: number; offset: number };

/** Reads `?page=` (1-based); anything missing, invalid or out of range falls back to the nearest valid page. */
export function pageWindow(
  raw: string | string[] | undefined,
  total: number,
  size: number = QUESTIONS_PAGE_SIZE,
): { page: number; pageCount: number; offset: number } {
  const pageCount = Math.max(1, Math.ceil(total / size));
  const requested = Number.parseInt(Array.isArray(raw) ? (raw[0] ?? "") : (raw ?? ""), 10);
  const page = Number.isFinite(requested) ? Math.min(Math.max(requested, 1), pageCount) : 1;
  return { page, pageCount, offset: (page - 1) * size };
}

/** A question for practice: never contains the correct answer. */
export type PracticeQuestion = {
  id: string;
  type: MarkableType;
  prompt: string;
  options: { id: string; text: string }[];
  case: { title: string; scenario: string } | null;
  /** FEAT-11: the translation in the interface language, shown under the English text. */
  translation: ContentText | null;
};

export type AnswerFeedback = {
  isCorrect: boolean;
  correctOptionIds: string[];
  numberAnswer: string | null;
  explanation: string | null;
  explanationTr: string | null;
  /** FEAT-10: why the chosen answer is wrong (empty when right or when no note exists), with translations. */
  mistakes: Bilingual[];
};

export const IMPORT_MAX_BYTES = 2 * 1024 * 1024;
export const IMPORT_MAX_ROWS = 500;

export type ImportRow = { row: number; prompt: string; type: string; errors: string[] };
export type ImportPreview = { rows: ImportRow[]; validCount: number; errorCount: number };

export const IMPORT_COLUMNS = [
  "type",
  "prompt",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "option_e",
  "option_f",
  "correct",
  "explanation",
] as const;

const LETTERS = ["a", "b", "c", "d", "e", "f"];

/** Turns the `correct` cell into option indexes (letters, or true/false). Returns null if unreadable. */
function parseCorrect(type: EditableType, raw: string): number[] | null {
  const value = raw.trim().toLowerCase();
  if (type === "truefalse") {
    if (["true", "t"].includes(value)) return [0];
    if (["false", "f"].includes(value)) return [1];
    return null;
  }
  const parts = value.split(/[\s,;]+/).filter(Boolean);
  const indexes = parts.map((part) => LETTERS.indexOf(part));
  return parts.length > 0 && indexes.every((i) => i >= 0) ? indexes : null;
}

export type ParsedImportRow = {
  row: number;
  input: QuestionInput | null;
  prompt: string;
  type: string;
  errors: string[];
};

/**
 * Validates spreadsheet rows (cells as text, first row = headers) against the question rules.
 * Pure, so it is shared by preview and confirm and easy to test.
 */
export function parseImportRows(table: string[][]): { rows: ParsedImportRow[]; fileError: string | null } {
  const [header, ...body] = table;
  const columns = (header ?? []).map((cell) => cell.trim().toLowerCase());
  const index = (name: string): number => columns.indexOf(name);
  if (["type", "prompt", "correct"].some((name) => index(name) === -1))
    return { rows: [], fileError: "headersMissing" };
  const dataRows = body.filter((cells) => cells.some((cell) => cell.trim() !== ""));
  if (dataRows.length === 0) return { rows: [], fileError: "noRows" };
  if (dataRows.length > IMPORT_MAX_ROWS) return { rows: [], fileError: "tooManyRows" };

  const rows = dataRows.map((cells, i): ParsedImportRow => {
    const cell = (name: string): string => (index(name) === -1 ? "" : (cells[index(name)] ?? "").trim());
    const type = cell("type").toLowerCase();
    const prompt = cell("prompt");
    const row = body.indexOf(cells) + 2;
    if (!(editableTypes as readonly string[]).includes(type))
      return { row, input: null, prompt, type, errors: ["typeInvalid"] };
    const editable = type as EditableType;
    const options = LETTERS.map((letter) => cell(`option_${letter}`));
    const lastFilled = options.reduce((last, text, k) => (text !== "" ? k : last), -1);
    const correctRaw = cell("correct");
    const correct = editable === "number" ? [] : parseCorrect(editable, correctRaw);
    const candidate = {
      type: editable,
      prompt,
      options: editable === "number" || editable === "truefalse" ? [] : options.slice(0, lastFilled + 1),
      correct: correct ?? [],
      numberAnswer: editable === "number" ? correctRaw : "",
      explanation: cell("explanation"),
    };
    const result = questionInputSchema.safeParse(candidate);
    const errors = result.success ? [] : [...new Set(result.error.issues.map((issue) => issue.message))];
    if (correct === null && !errors.includes("correctInvalid")) errors.unshift("correctInvalid");
    return { row: i + 2, input: result.success && correct !== null ? result.data : null, prompt, type, errors };
  });
  return { rows, fileError: null };
}
