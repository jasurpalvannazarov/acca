import { describe, expect, it } from "vitest";
import { markAnswer, parseNumberAnswer } from "@/lib/marking";

const single = { type: "SINGLE" as const, correctOptionIds: ["b"], numberAnswer: null };
const multiple = { type: "MULTIPLE" as const, correctOptionIds: ["a", "c"], numberAnswer: null };
const trueFalse = { type: "TRUE_FALSE" as const, correctOptionIds: ["f"], numberAnswer: null };
const number = { type: "NUMBER" as const, correctOptionIds: [], numberAnswer: "4500.0000" };

describe("parseNumberAnswer", () => {
  it("ignores spaces, commas and $, and reads decimals and negatives", () => {
    expect(parseNumberAnswer(" $4,500 ")).toBe(4500);
    expect(parseNumberAnswer("52.5")).toBe(52.5);
    expect(parseNumberAnswer("−1,000")).toBe(-1000);
  });

  it("rejects text that is not a number", () => {
    expect(parseNumberAnswer("4.5k")).toBeNull();
    expect(parseNumberAnswer("")).toBeNull();
    expect(parseNumberAnswer(null)).toBeNull();
  });
});

describe("markAnswer (all or nothing)", () => {
  it("single choice: exactly the correct option", () => {
    expect(markAnswer(single, { optionIds: ["b"], number: null })).toBe(true);
    expect(markAnswer(single, { optionIds: ["a"], number: null })).toBe(false);
    expect(markAnswer(single, { optionIds: ["a", "b"], number: null })).toBe(false);
  });

  it("multiple response: the whole correct set, nothing more or less", () => {
    expect(markAnswer(multiple, { optionIds: ["c", "a"], number: null })).toBe(true);
    expect(markAnswer(multiple, { optionIds: ["a"], number: null })).toBe(false);
    expect(markAnswer(multiple, { optionIds: ["a", "b", "c"], number: null })).toBe(false);
    expect(markAnswer(multiple, { optionIds: [], number: null })).toBe(false);
  });

  it("true/false", () => {
    expect(markAnswer(trueFalse, { optionIds: ["f"], number: null })).toBe(true);
    expect(markAnswer(trueFalse, { optionIds: ["t"], number: null })).toBe(false);
  });

  it("number entry: equal after removing formatting", () => {
    expect(markAnswer(number, { optionIds: [], number: "$4,500" })).toBe(true);
    expect(markAnswer(number, { optionIds: [], number: "4500.00" })).toBe(true);
    expect(markAnswer(number, { optionIds: [], number: "4501" })).toBe(false);
    expect(markAnswer(number, { optionIds: [], number: "abc" })).toBe(false);
  });

  it("never auto-marks written answers", () => {
    expect(
      markAnswer({ type: "WRITTEN", correctOptionIds: [], numberAnswer: null }, { optionIds: [], number: null }),
    ).toBe(false);
  });
});
