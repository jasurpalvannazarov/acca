import { describe, expect, it } from "vitest";
import { countdown, examDateSchema, isCalendarDate, localDate, pickWeakAreas } from "@/features/dashboard/schema";

describe("exam date", () => {
  it("accepts real calendar dates and null (clear)", () => {
    expect(isCalendarDate("2027-06-04")).toBe(true);
    expect(isCalendarDate("2028-02-29")).toBe(true);
    expect(examDateSchema.safeParse({ examDate: null }).success).toBe(true);
  });

  it("refuses impossible or malformed dates", () => {
    expect(isCalendarDate("2027-02-29")).toBe(false);
    expect(isCalendarDate("2027-13-01")).toBe(false);
    expect(isCalendarDate("04.06.2027")).toBe(false);
    expect(isCalendarDate("1999-12-31")).toBe(false);
    expect(examDateSchema.safeParse({ examDate: "2027-02-30" }).success).toBe(false);
  });
});

describe("countdown", () => {
  it("counts calendar days to the exam", () => {
    expect(countdown("2027-06-04", "2027-06-01")).toEqual({ kind: "future", days: 3 });
    expect(countdown("2027-03-31", "2027-03-27")).toEqual({ kind: "future", days: 4 });
  });

  it("has exam-day, past and no-date states", () => {
    expect(countdown("2027-06-04", "2027-06-04")).toEqual({ kind: "today" });
    expect(countdown("2027-06-04", "2027-06-10")).toEqual({ kind: "past", days: 6 });
    expect(countdown(null, "2027-06-04")).toEqual({ kind: "none" });
  });

  it("reads the local calendar date, not UTC", () => {
    expect(localDate(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
  });
});

describe("pickWeakAreas", () => {
  const ref = (moduleId: string) => ({
    moduleId,
    moduleTitle: moduleId,
    moduleTitleTr: null,
    courseId: "c1",
    courseTitle: "FA",
  });
  const attempts = (moduleId: string, correct: number, wrong: number) => [
    ...Array.from({ length: correct }, () => ({ ...ref(moduleId), isCorrect: true })),
    ...Array.from({ length: wrong }, () => ({ ...ref(moduleId), isCorrect: false })),
  ];

  it("returns the 3 modules with the lowest accuracy, lowest first", () => {
    const weak = pickWeakAreas([
      ...attempts("A", 9, 1),
      ...attempts("B", 1, 3),
      ...attempts("C", 5, 5),
      ...attempts("D", 2, 2),
    ]);
    expect(weak.map((w) => [w.moduleId, w.accuracy, w.total])).toEqual([
      ["B", 25, 4],
      ["C", 50, 10],
      ["D", 50, 4],
    ]);
  });

  it("is empty without practice attempts", () => {
    expect(pickWeakAreas([])).toEqual([]);
  });
});
