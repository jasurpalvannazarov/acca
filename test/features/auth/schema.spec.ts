import { describe, expect, it } from "vitest";
import { authErrorKey, localeSchema, signInSchema, signUpSchema } from "@/features/auth/schema";

const validSignUp = { name: "Jasur", email: "jasur@example.com", password: "password1", confirmPassword: "password1" };

describe("signUpSchema", () => {
  it("accepts a valid account", () => {
    expect(signUpSchema.safeParse(validSignUp).success).toBe(true);
  });

  it("rejects a password under 8 characters", () => {
    const result = signUpSchema.safeParse({ ...validSignUp, password: "short", confirmPassword: "short" });
    expect(result.error?.issues[0]?.message).toBe("passwordTooShort");
  });

  it("rejects passwords that do not match", () => {
    const result = signUpSchema.safeParse({ ...validSignUp, confirmPassword: "password2" });
    expect(result.error?.issues[0]).toMatchObject({ message: "passwordsDontMatch", path: ["confirmPassword"] });
  });
});

describe("signInSchema", () => {
  it("rejects an invalid email", () => {
    expect(signInSchema.safeParse({ email: "nope", password: "x" }).error?.issues[0]?.message).toBe("emailInvalid");
  });
});

describe("localeSchema", () => {
  it("accepts only supported languages", () => {
    expect(localeSchema.safeParse("en").success).toBe(true);
    expect(localeSchema.safeParse("fr").success).toBe(false);
  });
});

describe("authErrorKey", () => {
  it("maps Better Auth errors to message keys", () => {
    expect(authErrorKey({ status: 429 })).toBe("tooManyAttempts");
    expect(authErrorKey({ status: 403, code: "SIGN_UP_CLOSED" })).toBe("signUpClosed");
    expect(authErrorKey({ status: 401, code: "INVALID_EMAIL_OR_PASSWORD" })).toBe("invalidCredentials");
    expect(authErrorKey({ status: 422, code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" })).toBe("emailTaken");
    expect(authErrorKey({ status: 500 })).toBe("generic");
    expect(authErrorKey(null)).toBe("generic");
  });
});
