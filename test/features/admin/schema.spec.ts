import { describe, expect, it } from "vitest";
import { generatePassword, passwordInputSchema, studentInputSchema } from "@/features/admin/schema";

describe("student account input (FEAT-14)", () => {
  it("accepts a name, an email (stored lower-case) and a password of 8+ characters", () => {
    const parsed = studentInputSchema.parse({ name: " Aziza ", email: " Aziza@Example.com ", password: "abcd1234" });
    expect(parsed).toEqual({ name: "Aziza", email: "aziza@example.com", password: "abcd1234" });
  });

  it("names each problem with a translatable key", () => {
    const result = studentInputSchema.safeParse({ name: "", email: "no-at-sign", password: "short" });
    expect(result.success).toBe(false);
    const keys = result.error?.issues.map((i) => i.message);
    expect(keys).toEqual(expect.arrayContaining(["nameRequired", "emailInvalid", "passwordShort"]));
    expect(passwordInputSchema.safeParse({ password: "x".repeat(129) }).error?.issues[0]?.message).toBe("passwordLong");
  });

  it("generates a readable password without look-alike characters", () => {
    let i = 0;
    const password = generatePassword(() => i++);
    expect(password).toHaveLength(12);
    expect(passwordInputSchema.safeParse({ password }).success).toBe(true);
    expect(generatePassword((max) => max - 1, 20)).not.toMatch(/[0O1lI]/);
  });
});
