import { describe, expect, it } from "vitest";
import { studentsSectionOn } from "@/lib/sections";

describe("studentsSectionOn", () => {
  it("is off unless STUDENTS_SECTION is exactly 'on' (turned off by the developer, 2026-12-26)", () => {
    expect(studentsSectionOn({})).toBe(false);
    expect(studentsSectionOn({ STUDENTS_SECTION: "off" })).toBe(false);
    expect(studentsSectionOn({ STUDENTS_SECTION: "true" })).toBe(false);
    expect(studentsSectionOn({ STUDENTS_SECTION: "on" })).toBe(true);
  });
});
