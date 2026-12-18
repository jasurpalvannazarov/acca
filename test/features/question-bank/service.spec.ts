import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const fn = () => vi.fn();
  return {
    user: { findFirst: fn() },
    course: { findFirst: fn(), create: fn(), update: fn() },
    module: { findMany: fn(), create: fn(), update: fn(), deleteMany: fn() },
    moduleLesson: { upsert: fn() },
    questionCase: { upsert: fn(), findMany: fn() },
    question: { findMany: fn(), create: fn(), update: fn(), deleteMany: fn() },
    questionOption: { upsert: fn(), deleteMany: fn(), findMany: fn() },
    questionTranslation: { upsert: fn() },
    optionTranslation: { upsert: fn() },
    caseTranslation: { upsert: fn() },
    mockExam: { upsert: fn(), findMany: fn(), findUnique: fn(), update: fn(), delete: fn(), deleteMany: fn() },
    mockExamQuestion: { deleteMany: fn(), createMany: fn() },
    $transaction: fn(),
  };
});
vi.mock("@/lib/db", () => ({ db }));

import { PAPERS } from "@/features/question-bank/schema";
import {
  BankInvalidError,
  loadLessons,
  loadPaper,
  loadTopics,
  NoAccountError,
  seedPaper,
  seedPrivateSet,
  seedQuestionBank,
} from "@/features/question-bank/service";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const MOCKS = loadPaper("FA").slice(0, 1);
const AREAS = "ABCDEFGH".split("");
const ids = (prefix: string, values: string[]) =>
  values.map((externalId) => ({ id: `${prefix}${externalId}`, externalId }));
const allQuestionIds = MOCKS.flatMap((m) => [
  ...m.sectionA.map((q) => q.id),
  ...m.sectionB.flatMap((c) => c.parts.map((p) => p.id)),
]);

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockResolvedValue([]);
  db.course.findFirst.mockResolvedValue(null);
  db.course.create.mockResolvedValue({ id: "c1" });
  db.module.findMany.mockResolvedValue([]);
  db.module.create.mockImplementation(({ data }: { data: { position: number } }) =>
    Promise.resolve({ id: `m${data.position}` }),
  );
  db.questionCase.findMany.mockResolvedValue(
    ids(
      "case-",
      MOCKS.flatMap((m) => m.sectionB.map((c) => c.id)),
    ),
  );
  db.question.findMany.mockResolvedValue([]);
  db.mockExam.upsert.mockResolvedValue({ id: "e1", _count: { attempts: 0 } });
  db.mockExam.findUnique.mockResolvedValue(null);
  db.questionOption.findMany.mockResolvedValue([]);
});

describe("question bank seed", () => {
  it("creates the course, one module per syllabus area, every question and the mock with its sections", async () => {
    db.question.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce(ids("q-", allQuestionIds));
    const summary = await seedPaper("u1", "FA", MOCKS);
    expect(summary).toMatchObject({ course: "FA — Financial Accounting", mocks: 1, cases: 2 });
    expect(db.module.create).toHaveBeenCalledTimes(AREAS.length);
    expect(db.question.create).toHaveBeenCalledTimes(allQuestionIds.length);
    const created = db.question.create.mock.calls[0]?.[0].data;
    expect(created).toMatchObject({ externalId: "FA-M01-A01", type: "SINGLE", marks: 2, caseId: null });
    expect(db.questionCase.upsert.mock.calls[0]?.[0].where).toEqual({ externalId: "FA-M01-B1" });
    const slots = db.mockExamQuestion.createMany.mock.calls[0]?.[0].data as { section: string; position: number }[];
    expect(slots).toHaveLength(allQuestionIds.length);
    expect(slots.filter((s) => s.section === "A")).toHaveLength(35);
    expect(slots.every((s, i) => s.position === i + 1)).toBe(true);
  });

  it("seeding again updates in place: no new course, modules or questions, option ids kept", async () => {
    db.course.findFirst.mockResolvedValue({ id: "c1" });
    db.module.findMany.mockResolvedValue(
      Object.values(PAPERS.FA.areas).map((title, i) => ({ id: `m${i + 1}`, position: i + 1, title })),
    );
    db.question.findMany.mockResolvedValue(ids("q-", allQuestionIds));
    await seedPaper("u1", "FA", MOCKS);
    expect(db.course.create).not.toHaveBeenCalled();
    expect(db.module.create).not.toHaveBeenCalled();
    expect(db.question.create).not.toHaveBeenCalled();
    expect(db.question.update).toHaveBeenCalledTimes(allQuestionIds.length);
    expect(db.questionOption.upsert.mock.calls[0]?.[0].where).toEqual({
      questionId_position: { questionId: "q-FA-M01-A01", position: 1 },
    });
    expect(db.mockExam.upsert.mock.calls[0]?.[0].where).toEqual({ externalId: "FA-M01" });
    // FEAT-11: the mock title carries its translations (shown under the English title).
    expect(db.mockExam.upsert.mock.calls[0]?.[0].create.titleI18n).toEqual({
      ru: "FA пробный экзамен 1",
      uz: "FA sinov imtihoni 1",
    });
  });

  it("keeps the questions of a mock that already has attempts", async () => {
    db.mockExam.upsert.mockResolvedValue({ id: "e1", _count: { attempts: 2 } });
    db.mockExam.findUnique.mockResolvedValue({
      id: "e1",
      title: "FA mock 1",
      _count: { attempts: 2 },
      questions: allQuestionIds.map(() => ({ questionId: "" })),
    });
    const summary = await seedPaper("u1", "FA", MOCKS);
    expect(summary.lockedMocks).toBe(1);
    expect(db.mockExamQuestion.deleteMany).not.toHaveBeenCalled();
  });

  it("archives an attempted mock whose questions changed and seeds a fresh one, keeping every attempt (BUG-14-a)", async () => {
    db.mockExam.upsert.mockResolvedValue({ id: "e2", _count: { attempts: 0 } });
    db.mockExam.findUnique.mockResolvedValue({
      id: "e1",
      title: "FA mock 1",
      _count: { attempts: 2 },
      questions: [{ questionId: "old-part" }],
    });
    await seedPaper("u1", "FA", MOCKS);
    // Students' attempts stay: the old exam is archived (hidden, its externalId freed for the fresh one), not deleted.
    expect(db.mockExam.delete).not.toHaveBeenCalled();
    const archived = db.mockExam.update.mock.calls.find((call) => call[0].where.id === "e1")?.[0];
    expect(archived?.data.archivedAt).toBeInstanceOf(Date);
    expect(archived?.data.externalId).toMatch(/^FA-M01#archived-\d+$/);
    expect(archived?.data.externalId).not.toContain("-V");
    expect(db.mockExam.deleteMany).toHaveBeenCalledWith({
      where: { externalId: { startsWith: "FA-M", contains: "-V" } },
    });
    expect(db.mockExamQuestion.createMany).toHaveBeenCalled();
  });

  it("fails clearly when no account exists, before writing anything", async () => {
    db.user.findFirst.mockResolvedValue(null);
    await expect(seedQuestionBank()).rejects.toBeInstanceOf(NoAccountError);
    expect(db.course.create).not.toHaveBeenCalled();
  });

  it("refuses an invalid data folder", () => {
    expect(() => loadPaper("FA", "/nonexistent-root")).toThrow();
    expect(new BankInvalidError(["fa/mock-01.json: x"]).message).toContain("1 problem");
  });

  it("gives every batch a timeout long enough for a remote database (BUG-06-a)", async () => {
    db.question.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce(ids("q-", allQuestionIds));
    await seedPaper("u1", "FA", MOCKS);
    const calls = db.$transaction.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    for (const [operations, options] of calls) {
      expect((operations as unknown[]).length).toBeLessThanOrEqual(100);
      expect(options).toMatchObject({ timeout: 120_000 });
    }
  });

  it("stores each lesson per module and language, idempotently (FEAT-08)", async () => {
    const lessons = [
      { area: "A", locale: "en" as const, body: "# A" },
      { area: "A", locale: "ru" as const, body: "# А" },
    ];
    await seedPaper("u1", "FA", MOCKS, lessons);
    const calls = db.moduleLesson.upsert.mock.calls.map((c) => c[0]);
    expect(calls).toHaveLength(2);
    expect(calls).toEqual(
      expect.arrayContaining([
        {
          where: { moduleId_locale: { moduleId: "m1", locale: "en" } },
          create: { moduleId: "m1", locale: "en", body: "# A" },
          update: { body: "# A" },
        },
        {
          where: { moduleId_locale: { moduleId: "m1", locale: "ru" } },
          create: { moduleId: "m1", locale: "ru", body: "# А" },
          update: { body: "# А" },
        },
      ]),
    );
  });

  it("loads the real lesson files of both papers", () => {
    const fa = loadLessons("FA");
    // 8 area lessons + FEAT-12 topic lessons, each in uz, ru and en.
    expect(fa.filter((l) => !l.area.includes("-"))).toHaveLength(24);
    expect(fa.filter((l) => l.area.includes("-")).length % 3).toBe(0);
    expect(fa.some((l) => l.area === "FA-CH04" && l.locale === "uz")).toBe(true);
    expect(loadLessons("FR")).toHaveLength(12);
  });

  it("seeds the paper's section tests by externalId (FEAT-09)", async () => {
    db.question.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce(ids("q-", allQuestionIds));
    const summary = await seedPaper("u1", "FA", MOCKS);
    expect(summary.sectionTests).toBe(3);
    const tests = db.mockExam.upsert.mock.calls.map((c) => c[0]).filter((a) => a.create.kind === "SECTION_TEST");
    expect(tests.map((a) => [a.where.externalId, a.create.title])).toEqual([
      ["FA-T1", "FA section test 1: A–C"],
      ["FA-T2", "FA section test 2: D–E"],
      ["FA-T3", "FA section test 3: F–H"],
    ]);
  });
});

describe("FA topics seed (FEAT-12)", () => {
  it("lays FA out by topic: 19 topic modules with parts, a topic test each, 4 part tests; old area modules go", async () => {
    const topics = loadTopics("FA", loadPaper("FA"));
    expect(topics).not.toBeNull();
    const allMocks = loadPaper("FA");
    db.module.findMany
      .mockResolvedValueOnce([]) // ensureCourse: no modules yet
      .mockResolvedValueOnce([
        { id: "old-a", title: PAPERS.FA.areas.A, _count: { questions: 0, cases: 0 } },
        { id: "old-d", title: PAPERS.FA.areas.D, _count: { questions: 2, cases: 0 } },
      ]);
    db.mockExam.findMany.mockResolvedValue([
      { id: "legacy-1", _count: { attempts: 0 } },
      { id: "legacy-2", _count: { attempts: 3 } },
    ]);
    const summary = await seedPaper("u1", "FA", allMocks, [], new Map(), topics);
    const created = db.module.create.mock.calls.map((c) => c[0].data as { title: string; part: number });
    expect(created).toHaveLength(19);
    expect(created[0]).toMatchObject({ title: "Double entry bookkeeping (Chapter 3)", part: 1 });
    expect(created[18]).toMatchObject({ part: 4 });
    const exams = db.mockExam.upsert.mock.calls.map((c) => c[0].create as { kind: string; durationMinutes: number });
    expect(exams.filter((e) => e.kind === "TOPIC_TEST")).toHaveLength(19);
    expect(exams.filter((e) => e.kind === "TOPIC_TEST").every((e) => e.durationMinutes === 1440)).toBe(true);
    expect(exams.filter((e) => e.kind === "SECTION_TEST").map((e) => e.durationMinutes)).toEqual([120, 120, 120, 120]);
    expect(summary.sectionTests).toBe(23);
    // The empty old module goes; the one with the owner's own questions stays.
    expect(db.module.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["old-a"] } } });
    // Old section tests: removed, or kept as a mock when they have attempts.
    expect(db.mockExam.delete).toHaveBeenCalledWith({ where: { id: "legacy-1" } });
    expect(db.mockExam.update).toHaveBeenCalledWith({ where: { id: "legacy-2" }, data: { kind: "MOCK" } });
  });

  it("a paper without topics.json keeps its areas", () => {
    expect(loadTopics("FR", loadPaper("FR"))).toBeNull();
  });
});

describe("private mock set (FEAT-15)", () => {
  /** A temporary data root holding FA mock 1 renamed into the private set (FA-M01 → FA-N01, "FA new mock 1"). */
  function privateRoot(): string {
    const root = mkdtempSync(join(tmpdir(), "acca-fan-"));
    const dir = join(root, "prisma", "data", "fa-new");
    mkdirSync(dir, { recursive: true });
    const source = readFileSync(join(process.cwd(), "prisma", "data", "fa", "mock-01.json"), "utf8");
    writeFileSync(
      join(dir, "mock-01.json"),
      source.replaceAll("FA-M01", "FA-N01").replace('"FA mock 1"', '"FA new mock 1"'),
    );
    return root;
  }

  it("skips quietly while the set has no files", async () => {
    expect(await seedPrivateSet("u1", "FAN", mkdtempSync(join(tmpdir(), "acca-empty-")))).toBeNull();
    expect(db.course.create).not.toHaveBeenCalled();
  });

  it("seeds the set into the admin's own course that is never shared, with its own titles", async () => {
    const summary = await seedPrivateSet("u1", "FAN", privateRoot());
    expect(summary).toMatchObject({ course: "FA — new mocks", mocks: 1, cases: 2, sectionTests: 0 });
    expect(db.course.create.mock.calls[0]?.[0].data).toEqual({ userId: "u1", title: "FA — new mocks" });
    expect(db.course.update.mock.calls[0]?.[0].data).toMatchObject({ shared: false });
    const exam = db.mockExam.upsert.mock.calls[0]?.[0];
    expect(exam.where).toEqual({ externalId: "FA-N01" });
    expect(exam.create).toMatchObject({ title: "FA new mock 1", titleI18n: { ru: "FA новый пробный экзамен 1" } });
  });

  it("refuses a file in the set whose mock id is not in the set", async () => {
    const root = privateRoot();
    const file = join(root, "prisma", "data", "fa-new", "mock-01.json");
    writeFileSync(file, readFileSync(file, "utf8").replaceAll("FA-N01", "FA-M77"));
    await expect(seedPrivateSet("u1", "FAN", root)).rejects.toBeInstanceOf(BankInvalidError);
  });
});
