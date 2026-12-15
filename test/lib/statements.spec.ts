import { describe, expect, it } from "vitest";
import { lineCorrect, markStatements, readStatements, readStatementTranslation } from "@/lib/statements";

const statements = [
  {
    title: "Statement of profit or loss ($000)",
    lines: [
      { label: "Revenue", answer: 820, marks: 1 },
      { label: "Cost of sales", answer: 450, marks: 2 },
      { label: "Profit for the year", answer: 153, marks: 1 },
    ],
  },
];

describe("statement parts (FEAT-13)", () => {
  it("gives each correct line its marks; brackets, commas and a minus sign are accepted", () => {
    expect(markStatements(statements, ["820", "(450)", "-153"])).toEqual({ points: 4, allCorrect: true });
    expect(markStatements(statements, ["820", "455", ""])).toEqual({ points: 1, allCorrect: false });
    expect(markStatements(statements, [])).toEqual({ points: 0, allCorrect: false });
    expect(lineCorrect({ label: "x", answer: 1427, marks: 1 }, "1,427")).toBe(true);
    expect(lineCorrect({ label: "x", answer: 1427, marks: 1 }, "abc")).toBe(false);
  });

  it("reads stored statements and translations defensively", () => {
    expect(readStatements(statements)).toEqual(statements);
    expect(readStatements([{ title: "T", lines: [{ label: "A", answer: "x", marks: 1 }] }, 5])).toEqual([
      { title: "T", lines: [] },
    ]);
    expect(readStatements(null)).toEqual([]);
    expect(readStatementTranslation({ titles: ["Т"], labels: ["Выручка"] })).toEqual({
      titles: ["Т"],
      labels: ["Выручка"],
    });
    expect(readStatementTranslation({ titles: "x" })).toBeNull();
  });
});
