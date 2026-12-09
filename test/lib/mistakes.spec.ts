import { describe, expect, it } from "vitest";
import { mistakeNotes, readCommonMistakes } from "@/lib/mistakes";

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
