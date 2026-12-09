import { describe, expect, it } from "vitest";
import {
  pageWindow,
  parseImportRows,
  questionInputSchema,
  toStoredQuestion,
  type QuestionInput,
} from "@/features/practice/schema";

const base: QuestionInput = {
  type: "single",
  prompt: "Q?",
  options: ["A", "B"],
  correct: [1],
  numberAnswer: "",
  explanation: "",
};
const firstError = (input: QuestionInput): string | undefined =>
  questionInputSchema.safeParse(input).error?.issues[0]?.message;

describe("questionInputSchema", () => {
  it("accepts a valid question of each type", () => {
    expect(questionInputSchema.safeParse(base).success).toBe(true);
    expect(
      questionInputSchema.safeParse({ ...base, type: "multiple", options: ["A", "B", "C"], correct: [0, 2] }).success,
    ).toBe(true);
    expect(
      questionInputSchema.safeParse({ ...base, type: "number", options: [], correct: [], numberAnswer: "4,500" })
        .success,
    ).toBe(true);
    expect(questionInputSchema.safeParse({ ...base, type: "truefalse", options: [], correct: [1] }).success).toBe(true);
  });

  it("enforces the option and correct-answer rules per type", () => {
    expect(firstError({ ...base, options: ["A"] })).toBe("optionsCountSingle");
    expect(firstError({ ...base, correct: [0, 1] })).toBe("correctOne");
    expect(firstError({ ...base, options: ["A", ""] })).toBe("optionRequired");
    expect(firstError({ ...base, type: "multiple", options: ["A", "B"], correct: [0, 1] })).toBe(
      "optionsCountMultiple",
    );
    expect(firstError({ ...base, type: "multiple", options: ["A", "B", "C"], correct: [0] })).toBe("correctTwo");
    expect(firstError({ ...base, correct: [5] })).toBe("correctInvalid");
    expect(firstError({ ...base, correct: [] })).toBe("correctInvalid");
    expect(firstError({ ...base, type: "number", numberAnswer: "four" })).toBe("numberInvalid");
    expect(firstError({ ...base, type: "truefalse", correct: [] })).toBe("trueFalseRequired");
    expect(firstError({ ...base, prompt: " " })).toBe("promptRequired");
  });
});

describe("toStoredQuestion", () => {
  it("builds options with the correct flags", () => {
    expect(toStoredQuestion(base).options).toEqual([
      { text: "A", isCorrect: false, position: 1 },
      { text: "B", isCorrect: true, position: 2 },
    ]);
  });

  it("stores true/false as two fixed options and numbers without formatting", () => {
    expect(
      toStoredQuestion({ ...base, type: "truefalse", correct: [0] }).options.map((o) => [o.text, o.isCorrect]),
    ).toEqual([
      ["True", true],
      ["False", false],
    ]);
    expect(toStoredQuestion({ ...base, type: "number", numberAnswer: "$4,500" })).toMatchObject({
      numberAnswer: "4500",
      options: [],
    });
  });
});

describe("parseImportRows", () => {
  const header = [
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
  ];

  it("turns valid rows into question input", () => {
    const { rows, fileError } = parseImportRows([
      header,
      ["single", "Q1", "x", "y", "", "", "", "", "B", "why"],
      ["multiple", "Q2", "x", "y", "z", "", "", "", "A, C", ""],
      ["number", "Q3", "", "", "", "", "", "", "4,500", ""],
      ["truefalse", "Q4", "", "", "", "", "", "", "false", ""],
    ]);
    expect(fileError).toBeNull();
    expect(rows.map((r) => [r.row, r.errors])).toEqual([
      [2, []],
      [3, []],
      [4, []],
      [5, []],
    ]);
    expect(rows[1]?.input?.correct).toEqual([0, 2]);
    expect(rows[3]?.input?.correct).toEqual([1]);
  });

  it("reports every row's errors with its spreadsheet row number", () => {
    const { rows } = parseImportRows([
      header,
      ["essay", "Q1", "", "", "", "", "", "", "", ""],
      ["single", "", "x", "y", "", "", "", "", "Z", ""],
    ]);
    expect(rows[0]).toMatchObject({ row: 2, errors: ["typeInvalid"], input: null });
    expect(rows[1]?.errors).toEqual(expect.arrayContaining(["correctInvalid", "promptRequired"]));
  });

  it("rejects files without the required headers, without rows, or with too many rows", () => {
    expect(parseImportRows([["question", "answer"]]).fileError).toBe("headersMissing");
    expect(parseImportRows([header, ["", ""]]).fileError).toBe("noRows");
    const many = Array.from({ length: 501 }, () => ["truefalse", "Q", "", "", "", "", "", "", "true", ""]);
    expect(parseImportRows([header, ...many]).fileError).toBe("tooManyRows");
  });
});

describe("pageWindow (questions list, BUG-03-c)", () => {
  it("splits 213 questions into 5 pages of 50", () => {
    expect(pageWindow("2", 213)).toEqual({ page: 2, pageCount: 5, offset: 50 });
    expect(pageWindow("5", 213)).toEqual({ page: 5, pageCount: 5, offset: 200 });
  });

  it("falls back to a valid page for missing, invalid or out-of-range input", () => {
    expect(pageWindow(undefined, 213)).toMatchObject({ page: 1, offset: 0 });
    expect(pageWindow("abc", 213)).toMatchObject({ page: 1 });
    expect(pageWindow("99", 213)).toMatchObject({ page: 5 });
    expect(pageWindow("-3", 213)).toMatchObject({ page: 1 });
    expect(pageWindow(["3", "4"], 213)).toMatchObject({ page: 3 });
    expect(pageWindow("2", 0)).toEqual({ page: 1, pageCount: 1, offset: 0 });
  });
});
