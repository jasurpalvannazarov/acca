import { describe, expect, it } from "vitest";
import { bilingualMistakes, mistakeNotes, readCommonMistakes } from "@/lib/mistakes";

const choice = {
  type: "MULTIPLE" as const,
  options: [
    { id: "a", isCorrect: true, note: null },
    { id: "b", isCorrect: false, note: "B is a liability, not an asset." },
    { id: "c", isCorrect: false, note: "C is an expense." },
  ],
  commonMistakes: [],
};

describe("mistakeNotes", () => {
  it("explains each wrong option the owner chose", () => {
    expect(mistakeNotes(choice, { optionIds: ["a", "b"], number: null })).toEqual(["B is a liability, not an asset."]);
    expect(mistakeNotes(choice, { optionIds: ["a"], number: null })).toEqual([]);
  });

  it("explains a known typical wrong number, ignoring formatting", () => {
    const q = {
      type: "NUMBER" as const,
      options: [],
      commonMistakes: [{ answer: 5000, note: "You forgot to deduct the residual value." }],
    };
    expect(mistakeNotes(q, { optionIds: [], number: "$5,000" })).toEqual(["You forgot to deduct the residual value."]);
    expect(mistakeNotes(q, { optionIds: [], number: "4,000" })).toEqual([]);
    expect(mistakeNotes(q, { optionIds: [], number: "abc" })).toEqual([]);
  });
});

describe("readCommonMistakes", () => {
  it("keeps only well-formed entries", () => {
    expect(readCommonMistakes([{ answer: 1, note: "x" }, { answer: "2", note: "y" }, null])).toEqual([
      { answer: 1, note: "x" },
    ]);
    expect(readCommonMistakes(null)).toEqual([]);
  });
});

describe("bilingualMistakes (FEAT-11)", () => {
  const choice = {
    type: "SINGLE" as const,
    commonMistakes: null,
    translations: [{ commonMistakes: null }],
    options: [
      { id: "a", isCorrect: true, note: null, translations: [] },
      { id: "b", isCorrect: false, note: "A liability.", translations: [{ note: "Обязательство." }] },
      { id: "c", isCorrect: false, note: "An expense.", translations: [] },
    ],
  };

  it("gives each English note with its translation, none when a note is not translated", () => {
    expect(bilingualMistakes(choice, { optionIds: ["b"], number: null })).toEqual([
      { text: "A liability.", translation: "Обязательство." },
    ]);
    expect(bilingualMistakes(choice, { optionIds: ["c"], number: null })).toEqual([
      { text: "An expense.", translation: null },
    ]);
  });

  it("translates a typical wrong number and has no translation in English", () => {
    const number = {
      type: "NUMBER" as const,
      commonMistakes: [{ answer: 100, note: "Forgot the VAT." }],
      translations: [{ commonMistakes: [{ answer: 100, note: "Забыли НДС." }] }],
      options: [],
    };
    expect(bilingualMistakes(number, { optionIds: [], number: "100" })).toEqual([
      { text: "Forgot the VAT.", translation: "Забыли НДС." },
    ]);
    expect(bilingualMistakes({ ...number, translations: [] }, { optionIds: [], number: "100" })).toEqual([
      { text: "Forgot the VAT.", translation: null },
    ]);
    expect(bilingualMistakes({ ...number, type: "WRITTEN" }, { optionIds: [], number: "100" })).toEqual([]);
  });
});
