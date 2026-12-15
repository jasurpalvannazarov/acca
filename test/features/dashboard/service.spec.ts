import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  course: { findMany: vi.fn() },
  examAttempt: { findMany: vi.fn() },
  practiceAttempt: { findMany: vi.fn() },
  userSettings: { findUnique: vi.fn(), upsert: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ db }));
const paths = vi.hoisted(() => ({ getLearningPath: vi.fn() }));
vi.mock("@/features/courses/service", () => paths);

import { getDashboard, setExamDate } from "@/features/dashboard/service";

const done = { completions: [{ id: "x" }] };
const open = { completions: [] };

beforeEach(() => {
  vi.resetAllMocks();
  paths.getLearningPath.mockResolvedValue({ steps: [], mocks: [], nextId: null });
  db.course.findMany.mockResolvedValue([]);
  db.examAttempt.findMany.mockResolvedValue([]);
  db.practiceAttempt.findMany.mockResolvedValue([]);
  db.userSettings.findUnique.mockResolvedValue(null);
});

describe("dashboard service", () => {
  it("shows course progress with the learning path's next step to continue (FEAT-09)", async () => {
    paths.getLearningPath.mockImplementation((_user: string, courseId: string) =>
      Promise.resolve(
        courseId === "c1"
          ? {
              steps: [{ kind: "test", id: "t1", title: "FA section test 1", bestPercent: null, passed: false }],
              mocks: [],
              nextId: "t1",
            }
          : { steps: [], mocks: [], nextId: null },
      ),
    );
    db.course.findMany.mockResolvedValue([
      {
        id: "c1",
        title: "FA",
        modules: [
          { id: "m1", title: "A", ...done },
          { id: "m2", title: "B", ...open },
          { id: "m3", title: "C", ...open },
        ],
      },
      { id: "c2", title: "FR", modules: [{ id: "m4", title: "A", ...done }] },
    ]);
    const data = await getDashboard("u1");
    expect(data.courses).toEqual([
      {
        id: "c1",
        title: "FA",
        titleTr: null,
        completed: 1,
        total: 3,
        percent: 33,
        next: { title: "FA section test 1", titleTr: null, href: "/mock-exams/t1" },
      },
      { id: "c2", title: "FR", titleTr: null, completed: 1, total: 1, percent: 100, next: null },
    ]);
    expect(db.course.findMany.mock.calls[0]?.[0].where).toEqual({ OR: [{ userId: "u1" }, { shared: true }] });
  });

  it("lists the latest 5 submitted attempts with pass/fail and not-final state", async () => {
    const exam = { id: "e1", title: "FA mock 1", passPercent: 50 };
    db.examAttempt.findMany.mockResolvedValue([
      { id: "a2", submittedAt: new Date("2026-12-08T10:00:00Z"), score: 99, total: 200, mockExam: exam, answers: [] },
      {
        id: "a1",
        submittedAt: new Date("2026-12-07T10:00:00Z"),
        score: 70,
        total: 100,
        mockExam: exam,
        answers: [{ id: "w" }],
      },
    ]);
    const data = await getDashboard("u1");
    expect(data.recentScores.map((s) => [s.attemptId, s.percent, s.passed, s.pending])).toEqual([
      ["a2", 50, false, false],
      ["a1", 70, true, true],
    ]);
    expect(db.examAttempt.findMany.mock.calls[0]?.[0]).toMatchObject({
      where: { userId: "u1", submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      take: 5,
    });
  });

  it("finds weak areas from the owner's practice attempts and returns the stored exam date", async () => {
    const courseModule = { id: "m1", title: "Depreciation", course: { id: "c1", title: "FA" } };
    db.practiceAttempt.findMany.mockResolvedValue([
      { isCorrect: false, question: { module: courseModule } },
      { isCorrect: true, question: { module: courseModule } },
    ]);
    db.userSettings.findUnique.mockResolvedValue({ examDate: new Date("2027-06-04T00:00:00Z") });
    const data = await getDashboard("u1");
    expect(data.weakAreas).toEqual([
      {
        moduleId: "m1",
        moduleTitle: "Depreciation",
        moduleTitleTr: null,
        courseId: "c1",
        courseTitle: "FA",
        correct: 1,
        total: 2,
        accuracy: 50,
      },
    ]);
    expect(data.examDate).toBe("2027-06-04");
    expect(db.practiceAttempt.findMany.mock.calls[0]?.[0].where).toEqual({ userId: "u1" });
  });

  it("saves and clears the exam date as a calendar date", async () => {
    await setExamDate("u1", "2027-06-04");
    expect(db.userSettings.upsert).toHaveBeenCalledWith({
      where: { userId: "u1" },
      create: { userId: "u1", examDate: new Date("2027-06-04T00:00:00Z") },
      update: { examDate: new Date("2027-06-04T00:00:00Z") },
    });
    await setExamDate("u1", null);
    expect(db.userSettings.upsert.mock.calls[1]?.[0].update).toEqual({ examDate: null });
  });
});
