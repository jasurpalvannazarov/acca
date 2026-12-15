import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const mock = {
    module: { count: vi.fn() },
    question: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
    },
    practiceAttempt: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  mock.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(mock));
  return mock;
});
vi.mock("@/lib/db", () => ({ db }));

import * as service from "@/features/practice/service";

describe("practice service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(db));
    db.module.count.mockResolvedValue(1);
  });

  it("serves practice questions without correct answers and skips written parts", async () => {
    db.question.findMany.mockResolvedValue([
      {
        id: "q1",
        type: "SINGLE",
        prompt: "P",
        attempts: [],
        translations: [],
        options: [{ id: "o1", text: "A", translations: [] }],
        case: null,
      },
    ]);
    const questions = await service.getPracticeQuestions("u1", "m1");
    expect(questions[0]?.options[0]).toEqual({ id: "o1", text: "A" });
    expect(questions[0]?.translation).toBeNull();
    expect(db.question.findMany.mock.calls[0]?.[0].where).toEqual({
      moduleId: "m1",
      type: { notIn: ["WRITTEN", "PROFORMA"] },
    });
    expect(JSON.stringify(db.question.findMany.mock.calls[0]?.[0].select.options)).not.toContain("isCorrect");
    expect(questions[0]).not.toHaveProperty("attempts");
  });

  it("serves a round of at most 10: last answered wrong first, then unseen, then right (FEAT-12)", async () => {
    const q = (id: string, last: boolean | null) => ({
      id,
      type: "SINGLE",
      prompt: id,
      attempts: last === null ? [] : [{ isCorrect: last }],
      translations: [],
      options: [],
      case: null,
    });
    db.question.findMany.mockResolvedValue([
      q("right1", true),
      q("wrong1", false),
      ...Array.from({ length: 9 }, (_, i) => q(`new${i + 1}`, null)),
      q("wrong2", false),
    ]);
    const round = await service.getPracticeQuestions("u1", "m1");
    expect(round.map((r) => r.id)).toEqual(["wrong1", "wrong2", ...Array.from({ length: 8 }, (_, i) => `new${i + 1}`)]);
    expect(db.question.findMany.mock.calls[0]?.[0].select.attempts).toMatchObject({ where: { userId: "u1" }, take: 1 });
  });

  it("refuses another user's module", async () => {
    db.module.count.mockResolvedValue(0);
    await expect(service.getPracticeQuestions("u2", "m1")).rejects.toBeInstanceOf(service.NotFoundError);
  });

  it("marks an answer on the server, saves the attempt and reveals the answer", async () => {
    db.question.findFirst.mockResolvedValue({ id: "q1", moduleId: "m1" });
    db.question.findUniqueOrThrow.mockResolvedValue({
      type: "MULTIPLE",
      numberAnswer: null,
      explanation: "Because",
      commonMistakes: null,
      translations: [],
      options: [
        { id: "a", isCorrect: true },
        { id: "b", isCorrect: false },
        { id: "c", isCorrect: true },
      ],
    });
    const feedback = await service.answerQuestion("u1", "q1", { optionIds: ["a", "c", "zz"], number: null });
    expect(feedback).toEqual({
      isCorrect: true,
      correctOptionIds: ["a", "c"],
      numberAnswer: null,
      explanation: "Because",
      explanationTr: null,
      mistakes: [],
    });
    expect(db.practiceAttempt.create).toHaveBeenCalledWith({
      data: { userId: "u1", questionId: "q1", selectedOptionIds: ["a", "c"], numberAnswer: null, isCorrect: true },
    });
  });

  it("explains a wrong choice with the note of the chosen option (FEAT-10)", async () => {
    db.question.findFirst.mockResolvedValue({ id: "q1", moduleId: "m1" });
    db.question.findUniqueOrThrow.mockResolvedValue({
      type: "SINGLE",
      numberAnswer: null,
      explanation: "Inventory is an asset.",
      commonMistakes: null,
      translations: [],
      options: [
        { id: "a", isCorrect: true, note: null, translations: [] },
        { id: "b", isCorrect: false, note: "Trade payables are amounts owed — a liability.", translations: [] },
      ],
    });
    const feedback = await service.answerQuestion("u1", "q1", { optionIds: ["b"], number: null });
    expect(feedback.isCorrect).toBe(false);
    expect(feedback.mistakes).toEqual([{ text: "Trade payables are amounts owed — a liability.", translation: null }]);
  });

  it("stores a typed number without formatting and marks it", async () => {
    db.question.findFirst.mockResolvedValue({ id: "q2", moduleId: "m1" });
    db.question.findUniqueOrThrow.mockResolvedValue({
      type: "NUMBER",
      numberAnswer: { toString: () => "4500" },
      explanation: null,
      commonMistakes: null,
      translations: [],
      options: [],
    });
    const feedback = await service.answerQuestion("u1", "q2", { optionIds: [], number: "$4,600" });
    expect(feedback.isCorrect).toBe(false);
    expect(db.practiceAttempt.create.mock.calls[0]?.[0].data.numberAnswer).toBe("4600");
  });

  it("previews the generated template: four valid rows, one per type", async () => {
    const bytes = await service.buildImportTemplate();
    const preview = await service.previewImport("u1", "m1", "template.xlsx", bytes);
    expect(preview).toMatchObject({ validCount: 4, errorCount: 0 });
    expect(preview.rows.map((r) => r.type)).toEqual(["single", "multiple", "number", "truefalse"]);
  });

  it("reads CSV files and saves nothing when a row is invalid", async () => {
    const csv = Buffer.from("type,prompt,correct\ntruefalse,Q1,true\nsingle,Q2,A\n");
    const preview = await service.previewImport("u1", "m1", "q.csv", csv);
    expect(preview).toMatchObject({ validCount: 1, errorCount: 1 });
    await expect(service.confirmImport("u1", "m1", "q.csv", csv)).rejects.toMatchObject({ key: "rowsInvalid" });
    expect(db.question.create).not.toHaveBeenCalled();
  });

  it("saves all valid rows in one transaction after the existing questions", async () => {
    db.question.aggregate.mockResolvedValue({ _max: { position: 7 } });
    const csv = Buffer.from('type,prompt,correct\ntruefalse,Q1,true\nnumber,Q2,"1,000"\n');
    expect(await service.confirmImport("u1", "m1", "q.csv", csv)).toEqual({ count: 2 });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.question.create.mock.calls.map((c) => c[0].data.position)).toEqual([8, 9]);
  });

  it("rejects an unreadable file", async () => {
    await expect(service.previewImport("u1", "m1", "q.xlsx", Buffer.from("not a spreadsheet"))).rejects.toMatchObject({
      key: "unreadable",
    });
  });

  it("lists one page of 50 questions with the total (BUG-03-c)", async () => {
    db.question.count.mockResolvedValue(213);
    db.question.findMany.mockResolvedValue([
      { id: "q51", type: "SINGLE", prompt: "P", _count: { options: 4 }, case: { title: "Case" } },
    ]);
    const page = await service.listQuestions("u1", "m1", "2");
    expect(page).toMatchObject({ total: 213, page: 2, pageCount: 5, offset: 50 });
    expect(page.rows[0]).toEqual({ id: "q51", type: "SINGLE", prompt: "P", optionCount: 4, caseTitle: "Case" });
    expect(db.question.findMany.mock.calls[0]?.[0]).toMatchObject({ where: { moduleId: "m1" }, skip: 50, take: 50 });
  });

  it("serves the English question with its translation and bilingual feedback (FEAT-11)", async () => {
    db.question.findMany.mockResolvedValue([
      {
        id: "q1",
        type: "SINGLE",
        prompt: "Which is an asset?",
        attempts: [],
        translations: [{ prompt: "Что из этого актив?" }],
        options: [{ id: "o1", text: "Inventory", translations: [{ text: "Запасы" }] }],
        case: null,
      },
    ]);
    const [q] = await service.getPracticeQuestions("u1", "m1", "ru");
    expect(q?.prompt).toBe("Which is an asset?");
    expect(q?.options[0]?.text).toBe("Inventory");
    expect(q?.translation?.prompt).toBe("Что из этого актив?");
    expect(q?.translation?.options[0]?.text).toBe("Запасы");
    expect(db.question.findMany.mock.calls[0]?.[0].select.translations).toEqual({
      where: { locale: "ru" },
      select: { prompt: true },
    });

    db.question.findFirst.mockResolvedValue({ id: "q1", moduleId: "m1" });
    db.question.findUniqueOrThrow.mockResolvedValue({
      type: "SINGLE",
      numberAnswer: null,
      explanation: "Inventory is an asset.",
      commonMistakes: null,
      translations: [{ explanation: "Запасы — актив.", commonMistakes: null }],
      options: [
        { id: "a", isCorrect: true, note: null, translations: [] },
        {
          id: "b",
          isCorrect: false,
          note: "Payables are a liability.",
          translations: [{ note: "Кредиторы — обязательство." }],
        },
      ],
    });
    const feedback = await service.answerQuestion("u1", "q1", { optionIds: ["b"], number: null }, "ru");
    expect(feedback.explanation).toBe("Inventory is an asset.");
    expect(feedback.explanationTr).toBe("Запасы — актив.");
    expect(feedback.mistakes).toEqual([
      { text: "Payables are a liability.", translation: "Кредиторы — обязательство." },
    ]);
  });
});
