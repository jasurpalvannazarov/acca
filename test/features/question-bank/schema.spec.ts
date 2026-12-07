import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { formatErrors, mockFileSchema, toStoredParts, validateBank, type Paper } from "@/features/question-bank/schema";

function loadFiles(paper: Paper): { name: string; content: unknown }[] {
  const dir = join(process.cwd(), "prisma", "data", paper.toLowerCase());
  return readdirSync(dir)
    .filter((name) => /^mock-\d{2}\.json$/.test(name))
    .sort()
    .map((name) => ({ name, content: JSON.parse(readFileSync(join(dir, name), "utf8")) as unknown }));
}

describe.each(["FA", "FR"] as const)("%s data files", (paper) => {
  it("all 10 mocks follow the real exam format with unique ids", () => {
    const files = loadFiles(paper);
    expect(files).toHaveLength(10);
    const { mocks, errors } = validateBank(paper, files);
    expect(errors).toEqual([]);
    expect(mocks).toHaveLength(10);
  });
});

describe("question bank rules", () => {
  const fa = loadFiles("FA")[0]?.content as Record<string, unknown>;

  it("reports a broken option rule, a wrong count and a duplicate id", () => {
    const mock = mockFileSchema.parse(fa);
    const [first, ...rest] = mock.sectionA;
    const broken = { ...mock, sectionA: [{ ...first, id: rest[0]?.id }, ...rest.slice(0, 33)] };
    const { errors } = validateBank("FA", [{ name: "mock-x.json", content: broken }]);
    expect(errors).toEqual(
      expect.arrayContaining([
        "mock-x.json: FA-M01: section A needs 35 questions",
        expect.stringContaining("duplicate id"),
      ]),
    );
    const badSingle = { ...first, type: "single", options: ["a", "b"], correct: [0, 1] };
    expect(mockFileSchema.safeParse({ ...fa, sectionA: [badSingle] }).success).toBe(false);
  });

  it("refuses a written part whose guide does not add up, and FR sections in an FA file", () => {
    const fr = mockFileSchema.parse(loadFiles("FR")[0]?.content);
    const c1 = fr.sectionC?.[0];
    const written = c1?.parts.find((p) => p.type === "written");
    expect(written).toBeDefined();
    const wrong = { ...written, markingGuide: [{ point: "x", marks: 1 }] };
    expect(mockFileSchema.safeParse({ ...fr, sectionC: [{ ...c1, parts: [wrong] }] }).success).toBe(false);
    expect(formatErrors("FA", fr)).toEqual(expect.arrayContaining([expect.stringContaining("FA has no section C")]));
  });

  it("maps file questions to stored options and answers", () => {
    expect(
      toStoredParts({
        id: "FA-M01-A01",
        type: "multi",
        marks: 2,
        prompt: "P",
        explanation: "E",
        options: ["a", "b", "c"],
        correct: [0, 2],
      }),
    ).toEqual({
      type: "MULTIPLE",
      numberAnswer: null,
      options: [
        { text: "a", isCorrect: true, position: 1 },
        { text: "b", isCorrect: false, position: 2 },
        { text: "c", isCorrect: true, position: 3 },
      ],
    });
    expect(
      toStoredParts({ id: "FA-M01-A02", type: "number", marks: 2, prompt: "P", explanation: "E", correct: -1500.5 }),
    ).toMatchObject({
      type: "NUMBER",
      numberAnswer: "-1500.5",
    });
  });
});

describe("every answer in the files is accepted by the shared marking", () => {
  it.each(["FA", "FR"] as const)(
    "%s: all objective parts score full marks with their own correct answer",
    async (paper) => {
      const { markAnswer } = await import("@/lib/marking");
      const { mocks } = validateBank(paper, loadFiles(paper));
      const parts = mocks.flatMap((m) => [
        ...m.sectionA,
        ...[...m.sectionB, ...(m.sectionC ?? [])].flatMap((c) => c.parts),
      ]);
      const wrong = parts.filter((part) => {
        if (part.type === "written") return false;
        const stored = toStoredParts(part);
        const ids = stored.options.map((o) => String(o.position));
        const correctIds = stored.options.filter((o) => o.isCorrect).map((o) => String(o.position));
        const question = { type: stored.type, correctOptionIds: correctIds, numberAnswer: stored.numberAnswer };
        const given =
          part.type === "number"
            ? { optionIds: [], number: String(part.correct) }
            : { optionIds: correctIds, number: null };
        return ids.length + (stored.numberAnswer ? 1 : 0) === 0 || !markAnswer(question, given);
      });
      expect(wrong.map((p) => p.id)).toEqual([]);
    },
  );
});

describe("FR section B format", () => {
  it("needs five 2-mark parts per case", () => {
    const fr = mockFileSchema.parse(loadFiles("FR")[0]?.content);
    const [first, ...rest] = fr.sectionB;
    const merged = {
      ...first,
      parts: (first?.parts ?? []).map((p, i) => (i === 0 ? { ...p, marks: 4 } : p)).slice(0, 4),
    };
    const errors = formatErrors("FR", { ...fr, sectionB: [merged as (typeof fr.sectionB)[number], ...rest] });
    expect(errors).toContain("FR-M01-B1: needs 5 parts of 2 marks");
  });
});
