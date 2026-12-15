import { z } from "zod";

/** FEAT-14: same rule as sign-up (Better Auth `minPasswordLength: 8`), with an upper bound against huge inputs. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const passwordSchema = z.string().min(PASSWORD_MIN, "passwordShort").max(PASSWORD_MAX, "passwordLong");

export const studentInputSchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(100, "nameLong"),
  email: z.string().trim().toLowerCase().pipe(z.email("emailInvalid")),
  password: passwordSchema,
});

export type StudentInput = z.input<typeof studentInputSchema>;
export type StudentValues = z.output<typeof studentInputSchema>;

export const passwordInputSchema = z.object({ password: passwordSchema });

export type PasswordInput = z.input<typeof passwordInputSchema>;

export const studentIdSchema = z.string().min(1).max(64);

/** A row of the students list. */
export type StudentRow = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  /** Finished mock exams and tests. */
  finished: number;
  /** The newest finished attempt, or null. */
  last: { title: string; percent: number; passed: boolean; pending: boolean; submittedAt: string } | null;
};

/** One finished attempt of a student, as the admin sees it. */
export type StudentResult = {
  attemptId: string;
  examId: string;
  title: string;
  titleTr: string | null;
  kind: "MOCK" | "SECTION_TEST" | "TOPIC_TEST";
  submittedAt: string;
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  /** Written answers the student has not marked yet (FR Section C). */
  pending: boolean;
};

export type StudentResults = {
  student: { id: string; name: string; email: string };
  results: StudentResult[];
};

/** A readable random password for the "generate" button: no look-alike characters (0/O, 1/l/I). */
export function generatePassword(random: (max: number) => number, length = 12): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length }, () => alphabet[random(alphabet.length)]).join("");
}
