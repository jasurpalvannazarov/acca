import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const mock = {
    course: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    module: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    practiceAttempt: { findMany: vi.fn() },
    mockExam: { findMany: vi.fn() },
    moduleCompletion: { upsert: vi.fn(), deleteMany: vi.fn() },
    $transaction: vi.fn(),
  };
  mock.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(mock));
  return mock;
});
vi.mock("@/lib/db", () => ({ db }));

import * as service from "@/features/courses/service";

const courseRow = {
  id: "c1",
  title: "FA",
  description: null,
  modules: [
    { id: "m1", title: "One", position: 1, completions: [{ id: "x" }] },
    { id: "m2", title: "Two", position: 2, completions: [] },
    { id: "m3", title: "Three", position: 3, completions: [] },
  ],
};

describe("courses service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(db));
  });

  it("lists courses with module counts and completion %, filtered by owner", async () => {
    db.course.findMany.mockResolvedValue([courseRow]);
    expect(await service.listCourses("u1")).toEqual([
      {
        id: "c1",
        title: "FA",
        titleTr: null,
        description: null,
        moduleCount: 3,
        completedCount: 1,
        completionPercent: 33,
      },
    ]);
    // FEAT-14: the user's own courses and the shared bank.
    expect(db.course.findMany.mock.calls[0]?.[0].where).toEqual({ OR: [{ userId: "u1" }, { shared: true }] });
  });

  it("returns a course with its modules in order", async () => {
    db.course.findFirst.mockResolvedValue(courseRow);
    const course = await service.getCourse("u1", "c1");
    expect(course.modules.map((m) => [m.id, m.completed])).toEqual([
      ["m1", true],
      ["m2", false],
      ["m3", false],
    ]);
    expect(db.course.findFirst.mock.calls[0]?.[0].where).toEqual({
      AND: [{ id: "c1" }, { OR: [{ userId: "u1" }, { shared: true }] }],
    });
  });

  it("treats another user's course as not found", async () => {
    db.course.findFirst.mockResolvedValue(null);
    await expect(service.getCourse("u2", "c1")).rejects.toBeInstanceOf(service.NotFoundError);
    db.course.count.mockResolvedValue(0);
    await expect(service.deleteCourse("u2", "c1")).rejects.toBeInstanceOf(service.NotFoundError);
    expect(db.course.delete).not.toHaveBeenCalled();
  });

  it("deletes an owned course (children cascade in the database)", async () => {
    db.course.count.mockResolvedValue(1);
    await service.deleteCourse("u1", "c1");
    expect(db.course.delete).toHaveBeenCalledWith({ where: { id: "c1" } });
  });

  it("adds a new module at the end", async () => {
    db.course.count.mockResolvedValue(1);
    db.module.aggregate.mockResolvedValue({ _max: { position: 3 } });
    db.module.create.mockResolvedValue({ id: "m4" });
    await service.createModule("u1", "c1", { title: "Four", notes: "" });
    expect(db.module.create.mock.calls[0]?.[0].data).toEqual({ title: "Four", notes: "", courseId: "c1", position: 4 });
  });

  it("starts at position 1 in an empty course", async () => {
    db.course.count.mockResolvedValue(1);
    db.module.aggregate.mockResolvedValue({ _max: { position: null } });
    db.module.create.mockResolvedValue({ id: "m1" });
    await service.createModule("u1", "c1", { title: "One", notes: "" });
    expect(db.module.create.mock.calls[0]?.[0].data.position).toBe(1);
  });

  it("swaps positions with the neighbour when moving up", async () => {
    db.module.findFirst
      .mockResolvedValueOnce({ id: "m2", courseId: "c1", position: 2 })
      .mockResolvedValueOnce({ id: "m1", position: 1 });
    expect(await service.moveModule("u1", "m2", "up")).toBe(true);
    expect(db.module.update.mock.calls.map((call) => call[0])).toEqual([
      { where: { id: "m2" }, data: { position: -1 } },
      { where: { id: "m1" }, data: { position: 2 } },
      { where: { id: "m2" }, data: { position: 1 } },
    ]);
  });

  it("does nothing when the first module is moved up", async () => {
    db.module.findFirst.mockResolvedValueOnce({ id: "m1", courseId: "c1", position: 1 }).mockResolvedValueOnce(null);
    expect(await service.moveModule("u1", "m1", "up")).toBe(false);
    expect(db.module.update).not.toHaveBeenCalled();
  });

  it("marks and unmarks a module as complete", async () => {
    db.module.findFirst.mockResolvedValue({ id: "m1", courseId: "c1", position: 1 });
    await service.setModuleCompleted("u1", "m1", true);
    expect(db.moduleCompletion.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { userId: "u1", moduleId: "m1" } }),
    );
    await service.setModuleCompleted("u1", "m1", false);
    expect(db.moduleCompletion.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1", moduleId: "m1" } });
  });

  it("loads a module with its previous and next modules", async () => {
    db.module.findFirst
      .mockResolvedValueOnce({
        id: "m2",
        courseId: "c1",
        title: "Two",
        notes: "# Hi",
        position: 2,
        course: { title: "FA" },
        completions: [],
      })
      .mockResolvedValueOnce({ id: "m1", title: "One" })
      .mockResolvedValueOnce(null);
    expect(await service.getModule("u1", "c1", "m2")).toEqual({
      id: "m2",
      courseId: "c1",
      courseTitle: "FA",
      title: "Two",
      titleTr: null,
      notes: "# Hi",
      lesson: null,
      completed: false,
      previous: { id: "m1", title: "One", titleTr: null },
      next: null,
    });
  });

  it("returns the seeded lesson in the interface language, falling back to English (FEAT-08)", async () => {
    const base = {
      id: "m2",
      courseId: "c1",
      title: "Two",
      notes: "",
      position: 2,
      course: { title: "FA" },
      completions: [],
    };
    db.module.findFirst
      .mockResolvedValueOnce({
        ...base,
        lessons: [
          { locale: "en", body: "# Lesson" },
          { locale: "ru", body: "# Урок" },
        ],
      })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    expect((await service.getModule("u1", "c1", "m2", "ru")).lesson).toBe("# Урок");
    expect(db.module.findFirst.mock.calls[0]?.[0].select.lessons).toEqual({
      where: { locale: { in: ["ru", "en"] } },
      select: { locale: true, body: true },
    });

    db.module.findFirst
      .mockResolvedValueOnce({ ...base, lessons: [{ locale: "en", body: "# Lesson" }] })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    expect((await service.getModule("u1", "c1", "m2", "uz")).lesson).toBe("# Lesson");
  });

  it("builds the learning path from the owner's progress, practice and exams (FEAT-09)", async () => {
    db.course.count.mockResolvedValue(1);
    db.module.findMany.mockResolvedValue([
      { id: "m1", title: "A", completions: [{ id: "x" }] },
      { id: "m2", title: "B", completions: [] },
    ]);
    db.practiceAttempt.findMany.mockResolvedValue([
      { isCorrect: true, question: { moduleId: "m1" } },
      { isCorrect: false, question: { moduleId: "m1" } },
      { isCorrect: true, question: { moduleId: "m1" } },
    ]);
    db.mockExam.findMany.mockResolvedValue([
      {
        id: "t1",
        title: "FA section test 1",
        kind: "SECTION_TEST",
        passPercent: 50,
        attempts: [{ score: 99, total: 200 }],
        questions: [{ question: { moduleId: "m1" } }, { question: { moduleId: "m1" } }],
      },
      { id: "x1", title: "FA mock 1", kind: "MOCK", passPercent: 50, attempts: [], questions: [] },
    ]);
    const path = await service.getLearningPath("u1", "c1");
    expect(path.steps).toEqual([
      { kind: "module", id: "m1", title: "A", titleTr: null, completed: true, accuracy: 67, part: undefined },
      {
        kind: "test",
        testKind: "section",
        id: "t1",
        title: "FA section test 1",
        titleTr: null,
        bestPercent: 50,
        passed: false,
      },
      { kind: "module", id: "m2", title: "B", titleTr: null, completed: false, accuracy: null, part: undefined },
    ]);
    expect(path.nextId).toBe("t1");
    expect(db.practiceAttempt.findMany.mock.calls[0]?.[0].where).toEqual({
      userId: "u1",
      question: { module: { courseId: "c1" } },
    });
    // FEAT-14: bank exams of the shared course, scored only by this user's own attempts.
    const exams = db.mockExam.findMany.mock.calls[0]?.[0];
    expect(exams.where).toEqual({
      AND: [
        { courseId: "c1" },
        { OR: [{ userId: "u1" }, { externalId: { not: null }, course: { shared: true } }] },
        { archivedAt: null },
      ],
    });
    expect(exams.select.attempts.where).toEqual({ userId: "u1", submittedAt: { not: null } });
  });

  it("lets a student tick a module of the shared bank as their own completion (FEAT-14)", async () => {
    db.module.findFirst.mockResolvedValue({ courseId: "c1" });
    await service.setModuleCompleted("s1", "m1", true);
    expect(db.module.findFirst.mock.calls[0]?.[0].where).toEqual({
      id: "m1",
      course: { OR: [{ userId: "s1" }, { shared: true }] },
    });
    expect(db.moduleCompletion.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { userId: "s1", moduleId: "m1" } }),
    );
  });

  it("never lets a student change the bank: writes stay owner-only (FEAT-14)", async () => {
    db.course.count.mockResolvedValue(0);
    db.module.findFirst.mockResolvedValue(null);
    await expect(service.deleteCourse("s1", "c1")).rejects.toBeInstanceOf(service.NotFoundError);
    expect(db.course.count.mock.calls[0]?.[0].where).toEqual({ id: "c1", userId: "s1" });
    await expect(service.updateModule("s1", "m1", { title: "X", notes: "" })).rejects.toBeInstanceOf(
      service.NotFoundError,
    );
    expect(db.course.delete).not.toHaveBeenCalled();
    expect(db.module.update).not.toHaveBeenCalled();
  });

  it("refuses another user's course for the learning path", async () => {
    db.course.count.mockResolvedValue(0);
    await expect(service.getLearningPath("u2", "c1")).rejects.toBeInstanceOf(service.NotFoundError);
  });

  it("keeps the English title and gives its translation in the interface language (FEAT-11)", async () => {
    db.course.findMany.mockResolvedValue([
      {
        ...courseRow,
        title: "FA — Financial Accounting",
        titleI18n: { ru: "FA — Финансовый учёт", uz: "FA — Moliyaviy buxgalteriya" },
      },
    ]);
    const [course] = await service.listCourses("u1", "ru");
    expect(course?.title).toBe("FA — Financial Accounting");
    expect(course?.titleTr).toBe("FA — Финансовый учёт");
  });
});
