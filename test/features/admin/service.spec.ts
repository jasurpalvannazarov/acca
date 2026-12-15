import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  user: { findMany: vi.fn(), findFirst: vi.fn() },
  examAttempt: { findMany: vi.fn(), count: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ db }));
const auth = vi.hoisted(() => ({
  createStudentLogin: vi.fn(),
  resetLoginPassword: vi.fn(),
  EmailTakenError: class EmailTakenError extends Error {},
}));
vi.mock("@/lib/auth", () => auth);

import * as service from "@/features/admin/service";

const NOW = new Date("2026-12-15T10:00:00Z");

beforeEach(() => {
  vi.resetAllMocks();
});

describe("admin service (FEAT-14)", () => {
  it("lists only students, with finished exams and the newest result", async () => {
    db.user.findMany.mockResolvedValue([
      {
        id: "s1",
        name: "Aziza",
        email: "aziza@students.invalid",
        createdAt: NOW,
        _count: { examAttempts: 3 },
        examAttempts: [
          { score: 99, total: 200, submittedAt: NOW, mockExam: { title: "FA mock 2", passPercent: 50 }, answers: [] },
        ],
      },
      {
        id: "s2",
        name: "Bek",
        email: "bek@example.com",
        createdAt: NOW,
        _count: { examAttempts: 0 },
        examAttempts: [],
      },
    ]);
    expect(await service.listStudents()).toEqual([
      {
        id: "s1",
        name: "Aziza",
        login: "aziza",
        createdAt: NOW.toISOString(),
        finished: 3,
        last: { title: "FA mock 2", percent: 50, passed: false, pending: false, submittedAt: NOW.toISOString() },
      },
      { id: "s2", name: "Bek", login: "bek@example.com", createdAt: NOW.toISOString(), finished: 0, last: null },
    ]);
    expect(db.user.findMany.mock.calls[0]?.[0].where).toEqual({ role: "student" });
  });

  it("marks the newest result pending while written answers are not marked, like the results page (BUG-14-c)", async () => {
    db.user.findMany.mockResolvedValue([
      {
        id: "s1",
        name: "Aziza",
        email: "aziza@example.com",
        createdAt: NOW,
        _count: { examAttempts: 1 },
        examAttempts: [
          {
            score: 40,
            total: 100,
            submittedAt: NOW,
            mockExam: { title: "FR mock 1", passPercent: 50 },
            answers: [{ id: "x" }],
          },
        ],
      },
    ]);
    const [row] = await service.listStudents();
    expect(row?.last).toMatchObject({ percent: 40, pending: true });
    const select = db.user.findMany.mock.calls[0]?.[0].select.examAttempts.select;
    expect(select.answers).toEqual({ where: { marked: false }, select: { id: true }, take: 1 });
  });

  it("shows a student's finished results, newest first", async () => {
    db.user.findFirst.mockResolvedValue({ id: "s1", name: "Aziza", email: "aziza@example.com" });
    db.examAttempt.findMany.mockResolvedValue([
      {
        id: "a1",
        score: 140,
        total: 200,
        submittedAt: NOW,
        mockExam: { id: "e1", title: "FA mock 1", titleI18n: { ru: "FA пробный 1" }, kind: "MOCK", passPercent: 50 },
        answers: [],
      },
    ]);
    const data = await service.getStudentResults("s1", "ru");
    expect(data.results).toEqual([
      {
        attemptId: "a1",
        examId: "e1",
        title: "FA mock 1",
        titleTr: "FA пробный 1",
        kind: "MOCK",
        submittedAt: NOW.toISOString(),
        score: 140,
        total: 200,
        percent: 70,
        passed: true,
        pending: false,
      },
    ]);
    expect(db.examAttempt.findMany.mock.calls[0]?.[0].where).toEqual({ userId: "s1", submittedAt: { not: null } });
  });

  it("treats the admin or an unknown id as not a student", async () => {
    db.user.findFirst.mockResolvedValue(null);
    await expect(service.getStudentResults("admin1")).rejects.toBeInstanceOf(service.StudentNotFoundError);
    expect(db.user.findFirst.mock.calls[0]?.[0].where).toEqual({ id: "admin1", role: "student" });
    await expect(service.resetStudentPassword("admin1", "abcd1234")).rejects.toBeInstanceOf(
      service.StudentNotFoundError,
    );
    expect(auth.resetLoginPassword).not.toHaveBeenCalled();
  });

  it("opens an attempt only when it belongs to that student", async () => {
    db.user.findFirst.mockResolvedValue({ id: "s1", name: "Aziza", email: "aziza@example.com" });
    db.examAttempt.count.mockResolvedValue(0);
    await expect(service.studentOfAttempt("s1", "a9")).rejects.toBeInstanceOf(service.StudentNotFoundError);
    expect(db.examAttempt.count.mock.calls[0]?.[0].where).toEqual({ id: "a9", userId: "s1" });
    db.examAttempt.count.mockResolvedValue(1);
    expect(await service.studentOfAttempt("s1", "a1")).toEqual({ id: "s1", name: "Aziza" });
  });

  it("creates the account from a login (no name yet) and resets a student's password", async () => {
    auth.createStudentLogin.mockResolvedValue({ id: "s3" });
    expect(await service.createStudent({ login: "dilnoza", password: "abcd1234" })).toEqual({ id: "s3" });
    expect(auth.createStudentLogin).toHaveBeenCalledWith({
      name: "",
      email: "dilnoza@students.invalid",
      password: "abcd1234",
    });
    db.user.findFirst.mockResolvedValue({ id: "s3", name: "Dilnoza", email: "d@example.com" });
    await service.resetStudentPassword("s3", "newpass99");
    expect(auth.resetLoginPassword).toHaveBeenCalledWith("s3", "newpass99");
  });
});
