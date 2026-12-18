import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const fn = () => vi.fn();
  return {
    course: { findFirst: fn() },
    mockExam: {
      findFirst: fn(),
      findMany: fn(),
      count: fn(),
      findUniqueOrThrow: fn(),
      create: fn(),
      update: fn(),
      delete: fn(),
    },
    mockExamQuestion: { findMany: fn(), findFirst: fn(), deleteMany: fn() },
    examAttempt: {
      findFirst: fn(),
      findMany: fn(),
      findUniqueOrThrow: fn(),
      create: fn(),
      update: fn(),
      count: fn(),
      delete: fn(),
    },
    examAnswer: { findMany: fn(), findUnique: fn(), upsert: fn(), update: fn() },
    $transaction: fn(),
  };
});
vi.mock("@/lib/db", () => ({ db }));

import * as service from "@/features/mock-exams/service";

const NOW = new Date("2026-12-07T10:00:00Z");
const input = {
  title: "FA mock",
  courseId: "c1",
  durationMinutes: 120,
  passPercent: 50,
  mode: "random" as const,
  randomCount: 2,
  randomCases: 1,
  questionIds: [],
  caseIds: [],
};
const bankCourse = {
  modules: [
    {
      questions: [{ id: "q1" }, { id: "q2" }],
      cases: [
        {
          id: "k1",
          questions: [
            { id: "p1", type: "SINGLE" },
            { id: "p2", type: "NUMBER" },
          ],
        },
      ],
    },
  ],
};
const running = {
  id: "a1",
  mockExamId: "e1",
  startedAt: NOW,
  endsAt: new Date(NOW.getTime() + 3_600_000),
  submittedAt: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockResolvedValue([]);
  db.mockExam.findFirst.mockResolvedValue({ id: "e1", courseId: "c1" });
  db.mockExam.count.mockResolvedValue(1);
});

describe("mock exam CRUD", () => {
  it("creates an exam only from its own course, ordered by section", async () => {
    db.course.findFirst.mockResolvedValue(bankCourse);
    db.mockExam.create.mockResolvedValue({ id: "e1" });
    await service.createMockExam("u1", input, () => 0);
    expect(db.course.findFirst.mock.calls[0]?.[0].where).toEqual({ id: "c1", userId: "u1" });
    const slots = db.mockExam.create.mock.calls[0]?.[0].data.questions.create;
    expect(slots.map((s: { questionId: string; section: string }) => `${s.section}:${s.questionId}`)).toEqual([
      "A:q1",
      "A:q2",
      "B:p1",
      "B:p2",
    ]);
  });

  it("refuses another user's course and hand-picked questions from outside the course", async () => {
    db.course.findFirst.mockResolvedValue(null);
    await expect(service.createMockExam("u2", input)).rejects.toBeInstanceOf(service.NotFoundError);
    db.course.findFirst.mockResolvedValue(bankCourse);
    const picked = { ...input, mode: "pick" as const, questionIds: ["q1", "foreign"] };
    await expect(service.createMockExam("u1", picked)).rejects.toBeInstanceOf(service.NotFoundError);
  });

  it("refuses an exam with nothing to draw", async () => {
    db.course.findFirst.mockResolvedValue({ modules: [] });
    await expect(service.createMockExam("u1", input)).rejects.toBeInstanceOf(service.EmptyExamError);
  });

  it("keeps the question set once attempts exist", async () => {
    db.examAttempt.count.mockResolvedValue(1);
    await service.updateMockExam("u1", "e1", { ...input, title: "Renamed" });
    expect(db.mockExam.update).toHaveBeenCalledWith({
      where: { id: "e1" },
      data: { title: "Renamed", durationMinutes: 120, passPercent: 50 },
    });
    expect(db.course.findFirst).not.toHaveBeenCalled();
  });

  it("refuses to edit a topic test, which has no time limit and is kept by the seed (BUG-12-a)", async () => {
    db.mockExam.findFirst.mockResolvedValue({ id: "e1", courseId: "c1", kind: "TOPIC_TEST" });
    await expect(service.updateMockExam("u1", "e1", input)).rejects.toBeInstanceOf(service.ReadOnlyExamError);
    await expect(service.getMockExamForEdit("u1", "e1")).rejects.toBeInstanceOf(service.ReadOnlyExamError);
    expect(db.mockExam.update).not.toHaveBeenCalled();
  });

  it("keeps an exam from the question bank: it cannot be deleted, only its attempts", async () => {
    db.mockExam.findFirst.mockResolvedValue({ id: "e1", courseId: "c1", kind: "MOCK", externalId: "FA-M01" });
    await expect(service.deleteMockExam("u1", "e1")).rejects.toBeInstanceOf(service.SeededExamError);
    expect(db.mockExam.delete).not.toHaveBeenCalled();
    db.examAttempt.findFirst.mockResolvedValue({ id: "a1", mockExamId: "e1" });
    expect(await service.deleteAttempt("u1", "a1")).toEqual({ examId: "e1" });
    expect(db.examAttempt.delete).toHaveBeenCalledWith({ where: { id: "a1" } });
  });

  it("refuses to delete another user's attempt", async () => {
    db.examAttempt.findFirst.mockResolvedValue(null);
    await expect(service.deleteAttempt("u2", "a1")).rejects.toBeInstanceOf(service.NotFoundError);
    expect(db.examAttempt.delete).not.toHaveBeenCalled();
  });

  it("orders exams by the number in their title: FA mock 2 before FA mock 10", () => {
    const sorted = [{ title: "FA mock 10" }, { title: "FA mock 2" }, { title: "FA mock 1" }].sort(service.byTitle);
    expect(sorted.map((e) => e.title)).toEqual(["FA mock 1", "FA mock 2", "FA mock 10"]);
  });

  it("refuses to delete another user's exam", async () => {
    db.mockExam.findFirst.mockResolvedValue(null);
    await expect(service.deleteMockExam("u2", "e1")).rejects.toBeInstanceOf(service.NotFoundError);
    expect(db.mockExam.delete).not.toHaveBeenCalled();
  });
});

describe("attempts", () => {
  it("starts an attempt with a server end time and the exam's total marks", async () => {
    db.examAttempt.findMany.mockResolvedValue([]);
    db.mockExam.findUniqueOrThrow.mockResolvedValue({
      durationMinutes: 120,
      questions: [{ question: { marks: 2 } }, { question: { marks: 15 } }],
    });
    db.examAttempt.create.mockResolvedValue({ id: "a1" });
    await service.startAttempt("u1", "e1", NOW);
    expect(db.examAttempt.create.mock.calls[0]?.[0].data).toMatchObject({
      startedAt: NOW,
      endsAt: new Date("2026-12-07T12:00:00Z"),
      total: 17,
    });
  });

  it("resumes the running attempt instead of starting another", async () => {
    db.examAttempt.findMany.mockResolvedValue([{ id: "a1", endsAt: running.endsAt }]);
    expect(await service.startAttempt("u1", "e1", NOW)).toEqual({ id: "a1" });
    expect(db.examAttempt.create).not.toHaveBeenCalled();
    db.mockExam.findMany.mockResolvedValue([]);
    await service.listMockExams("s1");
    expect(db.mockExam.findMany.mock.calls[0]?.[0].where.AND).toContainEqual({ archivedAt: null });
  });

  it("keeps the admin's private set out of the shared list and lists only it under FA mocks (FEAT-15)", async () => {
    db.mockExam.findMany.mockResolvedValue([]);
    await service.listMockExams("u1");
    const shared = db.mockExam.findMany.mock.calls[0]?.[0].where.AND[0];
    // Exams without an externalId (built by hand) must stay: SQL NOT on NULL would drop them.
    expect(shared.AND[1]).toEqual({
      OR: [{ externalId: null }, { NOT: { externalId: { startsWith: "FA-N" } } }],
    });
    await service.listMockExams("u1", "en", "private");
    expect(db.mockExam.findMany.mock.calls[1]?.[0].where.AND[0]).toEqual({
      userId: "u1",
      externalId: { startsWith: "FA-N" },
    });
  });

  it("serves the exam screen without correct answers", async () => {
    db.examAttempt.findFirst.mockResolvedValue(running);
    db.mockExam.findUniqueOrThrow.mockResolvedValue({ id: "e1", title: "FA" });
    db.mockExamQuestion.findMany.mockResolvedValue([
      {
        section: "A",
        question: {
          id: "q1",
          type: "SINGLE",
          prompt: "P",
          marks: 2,
          translations: [],
          options: [{ id: "o1", text: "A", translations: [] }],
          case: null,
        },
      },
    ]);
    db.examAnswer.findMany.mockResolvedValue([
      { questionId: "q1", selectedOptionIds: ["o1"], numberAnswer: null, textAnswer: null },
    ]);
    const session = await service.getAttemptSession("u1", "a1", NOW);
    expect(session?.questions[0]).toMatchObject({ number: 1, section: "A", answer: { optionIds: ["o1"] } });
    expect(JSON.stringify(db.mockExamQuestion.findMany.mock.calls[0]?.[0].select)).not.toContain("isCorrect");
  });

  it("runs a topic test without a countdown, a mock with one (FEAT-12)", async () => {
    db.examAttempt.findFirst.mockResolvedValue(running);
    db.mockExamQuestion.findMany.mockResolvedValue([]);
    db.examAnswer.findMany.mockResolvedValue([]);
    db.mockExam.findUniqueOrThrow.mockResolvedValue({ id: "e1", title: "Test: Inventory", kind: "TOPIC_TEST" });
    expect((await service.getAttemptSession("u1", "a1", NOW))?.untimed).toBe(true);
    db.mockExam.findUniqueOrThrow.mockResolvedValue({ id: "e1", title: "FA mock 1", kind: "MOCK" });
    expect((await service.getAttemptSession("u1", "a1", NOW))?.untimed).toBe(false);
  });

  it("submits an expired attempt when it is opened", async () => {
    db.examAttempt.findFirst.mockResolvedValue({ ...running, endsAt: NOW });
    db.mockExamQuestion.findMany.mockResolvedValue([]);
    db.examAnswer.findMany.mockResolvedValue([]);
    expect(await service.getAttemptSession("u1", "a1", NOW)).toBeNull();
    expect(db.examAttempt.update).toHaveBeenCalledWith({ where: { id: "a1" }, data: { submittedAt: NOW, score: 0 } });
  });

  it("rejects answers after the end time and unknown options", async () => {
    db.examAttempt.findFirst.mockResolvedValue({ ...running, endsAt: NOW });
    const answer = { questionId: "q1", optionIds: ["o1"], number: null, text: null };
    await expect(service.saveAnswer("u1", "a1", answer, NOW)).rejects.toBeInstanceOf(service.AttemptClosedError);
    db.examAttempt.findFirst.mockResolvedValue(running);
    db.mockExamQuestion.findFirst.mockResolvedValue({ question: { type: "SINGLE", options: [{ id: "o1" }] } });
    await expect(service.saveAnswer("u1", "a1", { ...answer, optionIds: ["x"] }, NOW)).rejects.toBeInstanceOf(
      service.NotFoundError,
    );
    expect(db.examAnswer.upsert).not.toHaveBeenCalled();
  });

  it("saves the typed figures of a statement part, one per line (FEAT-13)", async () => {
    db.examAttempt.findFirst.mockResolvedValue(running);
    db.mockExamQuestion.findFirst.mockResolvedValue({
      question: {
        type: "PROFORMA",
        options: [],
        proforma: [
          {
            title: "SPL",
            lines: [
              { label: "Revenue", answer: 820, marks: 1 },
              { label: "Cost of sales", answer: 450, marks: 1 },
            ],
          },
        ],
      },
    });
    await service.saveAnswer(
      "u1",
      "a1",
      { questionId: "q1", optionIds: [], number: null, text: null, rows: ["820", "(450)", "extra"] },
      NOW,
    );
    expect(db.examAnswer.upsert.mock.calls[0]?.[0].update.rowAnswers).toEqual(["820", "(450)"]);
  });

  it("saves a number answer as a cleaned number", async () => {
    db.examAttempt.findFirst.mockResolvedValue(running);
    db.mockExamQuestion.findFirst.mockResolvedValue({ question: { type: "NUMBER", options: [] } });
    await service.saveAnswer("u1", "a1", { questionId: "q1", optionIds: [], number: "$4,800", text: null }, NOW);
    expect(db.examAnswer.upsert.mock.calls[0]?.[0].update).toEqual({
      selectedOptionIds: [],
      numberAnswer: "4800",
      textAnswer: null,
      rowAnswers: [],
    });
  });

  it("scores on submit all or nothing and leaves written answers to self-marking", async () => {
    db.examAttempt.findFirst.mockResolvedValue(running);
    const option = (id: string, isCorrect: boolean) => ({ id, isCorrect });
    db.mockExamQuestion.findMany.mockResolvedValue([
      {
        question: {
          id: "m",
          type: "MULTIPLE",
          marks: 2,
          numberAnswer: null,
          options: [option("a", true), option("b", true), option("c", false)],
        },
      },
      { question: { id: "n", type: "NUMBER", marks: 2, numberAnswer: { toString: () => "4800" }, options: [] } },
      { question: { id: "w", type: "WRITTEN", marks: 10, numberAnswer: null, options: [] } },
      { question: { id: "s", type: "SINGLE", marks: 2, numberAnswer: null, options: [option("x", true)] } },
    ]);
    db.examAnswer.findMany.mockResolvedValue([
      { questionId: "m", selectedOptionIds: ["a"], numberAnswer: null, textAnswer: null },
      { questionId: "n", selectedOptionIds: [], numberAnswer: { toString: () => "4800" }, textAnswer: null },
      { questionId: "w", selectedOptionIds: [], numberAnswer: null, textAnswer: "Goodwill is…" },
    ]);
    await service.submitAttempt("u1", "a1", NOW);
    expect(db.examAttempt.update).toHaveBeenCalledWith({ where: { id: "a1" }, data: { submittedAt: NOW, score: 2 } });
    const upserts = db.examAnswer.upsert.mock.calls.map((c) => c[0].update);
    expect(upserts).toEqual([
      { isCorrect: false, marked: true },
      { isCorrect: true, marked: true },
      { isCorrect: false, marked: false },
      { isCorrect: false, marked: true },
    ]);
  });

  it("does nothing when the attempt is already submitted", async () => {
    db.examAttempt.findFirst.mockResolvedValue({ ...running, submittedAt: NOW });
    await service.submitAttempt("u1", "a1", NOW);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("adds the awarded written points to the score", async () => {
    db.examAttempt.findFirst.mockResolvedValue({ ...running, submittedAt: NOW });
    const guide = [
      { point: "Goodwill", marks: 4 },
      { point: "NCI", marks: 6 },
    ];
    db.examAnswer.findUnique.mockResolvedValue({ question: { type: "WRITTEN", markingGuide: guide } });
    db.examAnswer.findMany.mockResolvedValue([
      { isCorrect: true, awardedPoints: [], question: { type: "SINGLE", marks: 2, markingGuide: null } },
      { isCorrect: false, awardedPoints: [1], question: { type: "WRITTEN", marks: 10, markingGuide: guide } },
    ]);
    expect(await service.markWrittenAnswer("u1", "a1", { questionId: "w", awarded: [1, 9] })).toEqual({ score: 8 });
    expect(db.examAnswer.update.mock.calls[0]?.[0].data).toEqual({ awardedPoints: [1], marked: true });
  });

  it("refuses to self-mark before submitting", async () => {
    db.examAttempt.findFirst.mockResolvedValue(running);
    await expect(service.markWrittenAnswer("u1", "a1", { questionId: "w", awarded: [0] })).rejects.toBeInstanceOf(
      service.NotFoundError,
    );
  });

  it("builds results per section with pass or fail; none while the attempt runs", async () => {
    db.examAttempt.findFirst.mockResolvedValue(running);
    expect(await service.getAttemptResult("u1", "a1", NOW)).toBeNull();

    db.examAttempt.findFirst.mockResolvedValue({ ...running, submittedAt: NOW });
    db.examAttempt.findUniqueOrThrow.mockResolvedValue({
      startedAt: NOW,
      submittedAt: new Date(NOW.getTime() + 600_000),
      score: 2,
      total: 4,
      mockExam: { id: "e1", title: "FA", passPercent: 50 },
      answers: [
        {
          questionId: "q1",
          selectedOptionIds: ["o1"],
          numberAnswer: null,
          textAnswer: null,
          awardedPoints: [],
          marked: true,
          isCorrect: true,
        },
      ],
    });
    const question = (id: string, section: string) => ({
      section,
      question: {
        id,
        type: "SINGLE",
        prompt: "P",
        marks: 2,
        numberAnswer: null,
        modelAnswer: null,
        markingGuide: null,
        explanation: null,
        translations: [],
        options: [{ id: "o1", text: "A", isCorrect: true, translations: [] }],
        case: null,
      },
    });
    db.mockExamQuestion.findMany.mockResolvedValue([question("q1", "A"), question("q2", "B")]);
    const result = await service.getAttemptResult("u1", "a1", NOW);
    expect(result).toMatchObject({ percent: 50, passed: true, durationSeconds: 600, pendingWritten: 0 });
    expect(result?.sections).toEqual([
      { section: "A", score: 2, total: 2 },
      { section: "B", score: 0, total: 2 },
    ]);
    expect(result?.questions[0]?.options[0]).toEqual({
      id: "o1",
      text: "A",
      isCorrect: true,
      selected: true,
      textTr: null,
    });
  });
});

describe("pass or fail in the attempt history (BUG-04-d)", () => {
  it("uses the exact ratio like the results page: 99 / 200 at 50% is a fail", async () => {
    db.mockExam.findUniqueOrThrow.mockResolvedValue({
      id: "e1",
      title: "Big mock",
      durationMinutes: 120,
      passPercent: 50,
      course: { id: "c1", title: "FA" },
      questions: [],
      attempts: [
        { id: "a1", startedAt: NOW, endsAt: NOW, submittedAt: NOW, score: 99, total: 200, answers: [] },
        { id: "a2", startedAt: NOW, endsAt: NOW, submittedAt: NOW, score: 100, total: 200, answers: [] },
      ],
    });
    const exam = await service.getMockExam("u1", "e1");
    expect(exam.attempts.map((a) => [a.percent, a.passed])).toEqual([
      [50, false],
      [50, true],
    ]);
    // FEAT-14: only this user's attempts are listed under a shared bank exam.
    expect(db.mockExam.findUniqueOrThrow.mock.calls[0]?.[0].select.attempts.where).toEqual({ userId: "u1" });
  });

  it("a student may open a bank exam of the shared course, not another user's own exam (FEAT-14)", async () => {
    db.mockExam.count.mockResolvedValue(0);
    await expect(service.getMockExam("s1", "e9")).rejects.toBeInstanceOf(service.NotFoundError);
    expect(db.mockExam.count.mock.calls[0]?.[0].where).toEqual({
      AND: [{ id: "e9" }, { OR: [{ userId: "s1" }, { externalId: { not: null }, course: { shared: true } }] }],
    });
    await expect(service.startAttempt("s1", "e9")).rejects.toBeInstanceOf(service.NotFoundError);
  });

  it("an archived (replaced) bank mock keeps its history but takes no new attempts (BUG-14-a)", async () => {
    db.mockExam.count.mockResolvedValue(0);
    await expect(service.startAttempt("s1", "e-old")).rejects.toBeInstanceOf(service.NotFoundError);
    expect(db.mockExam.count.mock.calls[0]?.[0].where.AND).toContainEqual({ archivedAt: null });
    expect(db.examAttempt.create).not.toHaveBeenCalled();
  });
});
