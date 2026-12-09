import { describe, expect, it } from "vitest";
import { completionPercent, courseInputSchema, moduleInputSchema, splitLessonTitle } from "@/features/courses/schema";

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
