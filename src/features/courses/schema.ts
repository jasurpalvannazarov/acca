import { z } from "zod";

// Messages are next-intl keys under "courses.validation"; components translate them.
export const courseInputSchema = z.object({
  title: z.string().trim().min(1, { message: "titleRequired" }).max(120, { message: "titleTooLong" }),
  description: z
    .string()
    .trim()
    .max(500, { message: "descriptionTooLong" })
    .transform((value) => (value === "" ? null : value))
    .nullable(),
});

export const moduleInputSchema = z.object({
  title: z.string().trim().min(1, { message: "titleRequired" }).max(120, { message: "titleTooLong" }),
  notes: z.string().max(100_000, { message: "notesTooLong" }),
});

export const idSchema = z.string().min(1).max(64);

export const moveDirectionSchema = z.enum(["up", "down"]);

export type CourseInput = z.input<typeof courseInputSchema>;
export type CourseValues = z.output<typeof courseInputSchema>;
export type ModuleInput = z.infer<typeof moduleInputSchema>;
export type MoveDirection = z.infer<typeof moveDirectionSchema>;

/** A course as the UI sees it (never a raw Prisma record). */
export type CourseSummary = {
  id: string;
  title: string;
  description: string | null;
  moduleCount: number;
  completedCount: number;
  completionPercent: number;
};

export type ModuleSummary = {
  id: string;
  title: string;
  position: number;
  completed: boolean;
};

export type CourseDetail = CourseSummary & { modules: ModuleSummary[] };

export type ModuleDetail = {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  notes: string;
  /** The seeded lesson in the interface language (FEAT-08); null for the owner's own modules. */
  lesson: string | null;
  completed: boolean;
  previous: { id: string; title: string } | null;
  next: { id: string; title: string } | null;
};

export { percentOf as completionPercent } from "@/lib/percent";

/** Splits a lesson's leading "# Title" line from its body, so the page keeps a single h1 (FEAT-08). */
export function splitLessonTitle(markdown: string): { title: string | null; body: string } {
  const match = /^#\s+(.+)\r?\n/.exec(markdown.trimStart());
  if (!match?.[1]) return { title: null, body: markdown };
  return { title: match[1].trim(), body: markdown.trimStart().slice(match[0].length).trimStart() };
}
