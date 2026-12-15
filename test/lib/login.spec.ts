import { describe, expect, it } from "vitest";
import { displayLogin, LOGIN_PATTERN, loginToEmail } from "@/lib/login";

describe("student logins (FEAT-14)", () => {
  it("turns a login into its reserved-domain email and back; an email stays an email", () => {
    expect(loginToEmail(" Diyorbek937 ")).toBe("diyorbek937@students.invalid");
    expect(displayLogin("diyorbek937@students.invalid")).toBe("diyorbek937");
    expect(loginToEmail("Owner@Example.com")).toBe("owner@example.com");
    expect(displayLogin("owner@example.com")).toBe("owner@example.com");
  });

  it("accepts short simple logins only", () => {
    expect(["diyorbek937", "aziza.k", "fa_2026", "a-b"].every((l) => LOGIN_PATTERN.test(l))).toBe(true);
    expect(["ab", "Diyorbek", "diyor bek", "-x1", "a@b", "x".repeat(33)].some((l) => LOGIN_PATTERN.test(l))).toBe(
      false,
    );
  });
});
