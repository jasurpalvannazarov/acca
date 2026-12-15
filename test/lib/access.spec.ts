import { describe, expect, it } from "vitest";
import { readableCourse, readableExam } from "@/lib/access";

describe("what a user may read (FEAT-14)", () => {
  it("courses: the user's own and the shared bank", () => {
    expect(readableCourse("s1")).toEqual({ OR: [{ userId: "s1" }, { shared: true }] });
  });

  it("exams: the user's own, and only seeded exams of a shared course — not the admin's hand-made ones", () => {
    expect(readableExam("s1")).toEqual({
      OR: [{ userId: "s1" }, { externalId: { not: null }, course: { shared: true } }],
    });
  });
});
