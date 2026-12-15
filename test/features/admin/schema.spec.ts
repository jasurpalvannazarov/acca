import { describe, expect, it } from "vitest";
import { generatePassword, passwordInputSchema, studentInputSchema } from "@/features/admin/schema";

describe("student account input (FEAT-14)", () => {
  it("takes only a login (stored lower-case) and a password of 8+ characters — the student gives their name", () => {
    const parsed = studentInputSchema.parse({ login: " Diyorbek937 ", password: "abcd1234" });
    expect(parsed).toEqual({ login: "diyorbek937", password: "abcd1234" });
  });

  it("names each problem with a translatable key", () => {
    const result = studentInputSchema.safeParse({ login: "a b", password: "short" });
    expect(result.success).toBe(false);
    const keys = result.error?.issues.map((i) => i.message);
    expect(keys).toEqual(expect.arrayContaining(["loginInvalid", "passwordShort"]));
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
