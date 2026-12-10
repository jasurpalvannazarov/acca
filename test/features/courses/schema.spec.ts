import { describe, expect, it } from "vitest";
import {
  buildLearningPath,
  completionPercent,
  courseInputSchema,
  moduleInputSchema,
  nextStepLink,
  splitLessonTitle,
} from "@/features/courses/schema";

describe("courseInputSchema", () => {
  it("trims the title and turns an empty description into null", () => {
    expect(courseInputSchema.parse({ title: "  FA  ", description: "  " })).toEqual({ title: "FA", description: null });
  });

  it("rejects an empty or too long title and a long description", () => {
    expect(courseInputSchema.safeParse({ title: " ", description: null }).error?.issues[0]?.message).toBe(
      "titleRequired",
    );
    expect(courseInputSchema.safeParse({ title: "x".repeat(121), description: null }).error?.issues[0]?.message).toBe(
      "titleTooLong",
    );
    expect(courseInputSchema.safeParse({ title: "FA", description: "x".repeat(501) }).error?.issues[0]?.message).toBe(
      "descriptionTooLong",
    );
  });
});

describe("moduleInputSchema", () => {
  it("accepts empty notes", () => {
    expect(moduleInputSchema.safeParse({ title: "1. Intro", notes: "" }).success).toBe(true);
  });
});

describe("completionPercent", () => {
  it("rounds and handles empty courses", () => {
    expect(completionPercent(1, 3)).toBe(33);
    expect(completionPercent(0, 0)).toBe(0);
    expect(completionPercent(4, 4)).toBe(100);
  });
});

describe("splitLessonTitle (FEAT-08)", () => {
  it("takes the leading # title off the lesson body", () => {
    expect(splitLessonTitle("# A. Урок\n\n## Раздел\nТекст")).toEqual({ title: "A. Урок", body: "## Раздел\nТекст" });
  });

  it("leaves a lesson without a title as it is", () => {
    expect(splitLessonTitle("## Only a section\nText")).toEqual({ title: null, body: "## Only a section\nText" });
  });
});

describe("learning path (FEAT-09)", () => {
  const mod = (id: string, completed: boolean) => ({ id, title: id, completed, accuracy: null });
  const exam = (
    id: string,
    kind: "MOCK" | "SECTION_TEST",
    moduleIds: string[],
    best: number | null,
    passed = false,
  ) => ({
    id,
    title: id,
    kind,
    moduleIds,
    bestPercent: best,
    passed,
  });

  it("puts each section test after the last of its modules and the mocks at the end", () => {
    const path = buildLearningPath({
      modules: [mod("A", true), mod("B", true), mod("C", false)],
      exams: [
        exam("T1", "SECTION_TEST", ["B", "A"], 40),
        exam("T2", "SECTION_TEST", ["C"], null),
        exam("M1", "MOCK", ["A"], null),
      ],
    });
    expect(path.steps.map((s) => s.id)).toEqual(["A", "B", "T1", "C", "T2"]);
    expect(path.mocks.map((m) => m.id)).toEqual(["M1"]);
  });

  it("recommends the first unfinished step: an unpassed test before the next lesson", () => {
    const path = buildLearningPath({
      modules: [mod("A", true), mod("B", false)],
      exams: [exam("T1", "SECTION_TEST", ["A"], 40)],
    });
    expect(path.nextId).toBe("T1");
    expect(nextStepLink("c1", path)).toEqual({ title: "T1", titleTr: null, href: "/mock-exams/T1" });
  });

  it("moves on to an untaken mock, then to nothing when all is done", () => {
    const done = buildLearningPath({
      modules: [mod("A", true)],
      exams: [exam("T1", "SECTION_TEST", ["A"], 80, true), exam("M1", "MOCK", [], null)],
    });
    expect(nextStepLink("c1", done)).toEqual({ title: "M1", titleTr: null, href: "/mock-exams/M1" });
    const all = buildLearningPath({ modules: [mod("A", true)], exams: [exam("M1", "MOCK", [], 60, true)] });
    expect(all.nextId).toBeNull();
    expect(nextStepLink("c1", all)).toBeNull();
  });

  it("links a module step to its lesson", () => {
    const path = buildLearningPath({ modules: [mod("A", false)], exams: [] });
    expect(nextStepLink("c1", path)).toEqual({ title: "A", titleTr: null, href: "/courses/c1/modules/A" });
  });
});
