import { z } from "zod";
import { locales } from "@/i18n/locales";

// Messages are next-intl keys (under "validation"); components translate them.
// FEAT-14: the field takes a student's login or an email (the admin); `loginToEmail` turns it into Better Auth's email.
export const signInSchema = z.object({
  email: z.string().trim().min(1, { message: "loginRequired" }).max(254),
  password: z.string().min(1, { message: "passwordTooShort" }),
});

/** FEAT-14: the name a student gives on first sign-in (the admin creates the account with a login only). */
export const ownNameSchema = z.object({
  name: z.string().trim().min(1, { message: "nameRequired" }).max(100, { message: "nameTooLong" }),
});

export type OwnNameValues = z.infer<typeof ownNameSchema>;

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, { message: "nameRequired" }).max(120),
    email: z.email({ message: "emailInvalid" }),
    password: z.string().min(8, { message: "passwordTooShort" }).max(128),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "passwordsDontMatch",
    path: ["confirmPassword"],
  });

export const localeSchema = z.enum(locales);

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;

export type AuthErrorKey = "invalidCredentials" | "signUpClosed" | "tooManyAttempts" | "emailTaken" | "generic";

/** Maps a Better Auth error (HTTP status + code) to a message key under "errors". */
export function authErrorKey(error: { status?: number; code?: string } | null | undefined): AuthErrorKey {
  if (!error) return "generic";
  if (error.status === 429) return "tooManyAttempts";
  if (error.code === "SIGN_UP_CLOSED" || error.status === 403) return "signUpClosed";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD" || error.status === 401) return "invalidCredentials";
  if (error.code?.startsWith("USER_ALREADY_EXISTS")) return "emailTaken";
  return "generic";
}
