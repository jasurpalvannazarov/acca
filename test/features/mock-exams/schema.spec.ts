import { describe, expect, it } from "vitest";
import {
  formatClock,
  isPassed,
  mockExamInputSchema,
  numberSlots,
  orderExamQuestions,
  percentOf,
  pickRandom,
  questionCountOf,
  readGuide,
  sectionScores,
  writtenPoints,
} from "@/features/mock-exams/schema";

const valid = {
  title: "FA mock 1",
  courseId: "c1",
  durationMinutes: 120,
  passPercent: 50,
  mode: "random" as const,
  randomCount: 35,
  randomCases: 2,
  questionIds: [],
  caseIds: [],
};

describe("mockExamInputSchema", () => {
  it("accepts a random exam", () => {
    expect(mockExamInputSchema.safeParse(valid).success).toBe(true);
  });

  it("names the invalid fields", () => {
    const result = mockExamInputSchema.safeParse({ ...valid, title: " ", durationMinutes: 0, passPercent: 101 });
    const messages = result.success ? [] : result.error.issues.map((i) => i.message);
    expect(messages).toEqual(expect.arrayContaining(["titleRequired", "durationInvalid", "passInvalid"]));
  });

  it("requires at least one question in either mode", () => {
    const random = mockExamInputSchema.safeParse({ ...valid, randomCount: 0, randomCases: 0 });
    const pick = mockExamInputSchema.safeParse({ ...valid, mode: "pick" });
    expect(random.success ? null : random.error.issues[0]?.message).toBe("questionsRequired");
    expect(pick.success ? null : pick.error.issues[0]?.message).toBe("questionsRequired");
    expect(mockExamInputSchema.safeParse({ ...valid, mode: "pick", caseIds: ["k1"] }).success).toBe(true);
  });
});

describe("orderExamQuestions", () => {
  it("puts single questions in A, objective cases in B and written cases in C, each case whole and in order", () => {
    const slots = orderExamQuestions(
      ["q1", "q2"],
      [
        {
          id: "c",
          parts: [
            { id: "w1", type: "NUMBER" },
            { id: "w2", type: "WRITTEN" },
          ],
        },
        {
          id: "b",
          parts: [
            { id: "b1", type: "SINGLE" },
            { id: "b2", type: "MULTIPLE" },
          ],
        },
      ],
    );
    expect(slots).toEqual([
      { questionId: "q1", section: "A", position: 1 },
      { questionId: "q2", section: "A", position: 2 },
      { questionId: "b1", section: "B", position: 3 },
      { questionId: "b2", section: "B", position: 4 },
      { questionId: "w1", section: "C", position: 5 },
      { questionId: "w2", section: "C", position: 6 },
    ]);
  });

  it("returns nothing for an empty choice", () => {
    expect(orderExamQuestions([], [])).toEqual([]);
  });
});

describe("pickRandom", () => {
  it("draws the asked number without repeats", () => {
    const drawn = pickRandom(["a", "b", "c", "d"], 3, () => 0.5);
    expect(drawn).toHaveLength(3);
    expect(new Set(drawn).size).toBe(3);
  });

  it("never draws more than there are", () => {
    expect(pickRandom(["a", "b"], 5)).toHaveLength(2);
    expect(pickRandom(["a"], 0)).toEqual([]);
  });
});

describe("scoring helpers", () => {
  const guide = [
    { point: "Goodwill at cost", marks: 2 },
    { point: "NCI at fair value", marks: 3 },
  ];

  it("sums only the awarded guide points, once each", () => {
    expect(writtenPoints(guide, [1, 1, 0])).toBe(5);
    expect(writtenPoints(guide, [7])).toBe(0);
  });

  it("reads a malformed guide as empty", () => {
    expect(readGuide([{ point: "x", marks: 1 }, { nope: true }, "y"])).toEqual([{ point: "x", marks: 1 }]);
    expect(readGuide(null)).toEqual([]);
  });

  it("totals per section, skipping empty sections", () => {
    expect(
      sectionScores([
        { section: "A", marks: 2, points: 2 },
        { section: "A", marks: 2, points: 0 },
        { section: "C", marks: 20, points: 12 },
      ]),
    ).toEqual([
      { section: "A", score: 2, total: 4 },
      { section: "C", score: 12, total: 20 },
    ]);
  });

  it("rounds percentages and formats clocks", () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(0, 0)).toBe(0);
    expect(formatClock(7265)).toBe("2:01:05");
    expect(formatClock(59.9)).toBe("0:59");
    expect(formatClock(-3)).toBe("0:00");
  });
});

describe("isPassed", () => {
  it("compares the exact ratio with the pass mark", () => {
    expect(isPassed(99, 200, 50)).toBe(false);
    expect(isPassed(100, 200, 50)).toBe(true);
    expect(isPassed(0, 0, 50)).toBe(false);
  });
});

describe("question numbering like the real exam (after the ACCA FA specimen)", () => {
  it("numbers an FA mock 1–37: a 15-mark case is one question with parts (a)–(e)", () => {
    const slots = [
      ...Array.from({ length: 35 }, () => ({ caseId: null, marks: 2 })),
      ...Array.from({ length: 5 }, () => ({ caseId: "B1", marks: 3 })),
      ...Array.from({ length: 5 }, () => ({ caseId: "B2", marks: 3 })),
    ];
    const numbers = numberSlots(slots);
    expect(numbers[34]).toEqual({ number: 35, part: null });
    expect(numbers.slice(35, 40)).toEqual(["a", "b", "c", "d", "e"].map((part) => ({ number: 36, part })));
    expect(numbers[44]).toEqual({ number: 37, part: "e" });
    expect(questionCountOf(slots)).toBe(37);
  });

  it("keeps one number per part in a case of 2-mark OT questions (FR Section B)", () => {
    const slots = Array.from({ length: 5 }, () => ({ caseId: "FR-B1", marks: 2 }));
    expect(numberSlots(slots).map((n) => n.number)).toEqual([1, 2, 3, 4, 5]);
    expect(questionCountOf([])).toBe(0);
  });
});
