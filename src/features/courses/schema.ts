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
  /** Stored title (used by the edit form and the seed). */
  title: string;
  /** FEAT-11: translation of a seeded title in the interface language, shown under the English title. */
  titleTr: string | null;
  description: string | null;
  moduleCount: number;
  completedCount: number;
  completionPercent: number;
};

export type ModuleSummary = {
  id: string;
  title: string;
  titleTr: string | null;
  position: number;
  completed: boolean;
};

export type CourseDetail = CourseSummary & { modules: ModuleSummary[] };

export type ModuleDetail = {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  /** FEAT-11: translation of the seeded title in the interface language (shown under the English title). */
  titleTr: string | null;
  notes: string;
  /** The seeded lesson in the interface language (FEAT-08); null for the owner's own modules. */
  lesson: string | null;
  completed: boolean;
  previous: { id: string; title: string; titleTr: string | null } | null;
  next: { id: string; title: string; titleTr: string | null } | null;
};

export { percentOf as completionPercent } from "@/lib/percent";

/** Splits a lesson's leading "# Title" line from its body, so the page keeps a single h1 (FEAT-08). */
export function splitLessonTitle(markdown: string): { title: string | null; body: string } {
  const match = /^#\s+(.+)\r?\n/.exec(markdown.trimStart());
  if (!match?.[1]) return { title: null, body: markdown };
  return { title: match[1].trim(), body: markdown.trimStart().slice(match[0].length).trimStart() };
}

// ---------- learning path (FEAT-09) ----------

export type PathModuleStep = {
  kind: "module";
  id: string;
  title: string;
  titleTr?: string | null;
  completed: boolean;
  /** Practice accuracy in %, null before the first practice answer. */
  accuracy: number | null;
  /** FEAT-12: the course part (seeded FA topics); null for modules outside the schedule. */
  part?: number | null;
};

export type PathExam = {
  id: string;
  title: string;
  titleTr?: string | null;
  bestPercent: number | null;
  passed: boolean;
};

/** FEAT-12: `topic` = the short test after one topic, `section` = a section / part test after a group. */
export type PathTestStep = PathExam & { kind: "test"; testKind: "topic" | "section" };
export type PathStep = PathModuleStep | PathTestStep;

export type LearningPath = {
  steps: PathStep[];
  mocks: PathExam[];
  /** The recommended next step (module, section test or mock); null when everything is done. */
  nextId: string | null;
};

type PathInput = {
  modules: Omit<PathModuleStep, "kind">[];
  exams: (PathExam & { kind: "MOCK" | "SECTION_TEST" | "TOPIC_TEST"; moduleIds: string[] })[];
};

/**
 * Lesson → practice → section test → … → mocks. A section test follows the last of its modules; nothing is locked,
 * the first unfinished step (module not studied, test not passed, mock not taken) is the recommended one.
 */
export function buildLearningPath({ modules, exams }: PathInput): LearningPath {
  const order = new Map(modules.map((m, index) => [m.id, index]));
  // Topic tests come right after their topic, before a part test placed after the same module.
  const tests = [
    ...exams.filter((e) => e.kind === "TOPIC_TEST"),
    ...exams.filter((e) => e.kind === "SECTION_TEST"),
  ];
  const placeOf = (moduleIds: string[]): number =>
    Math.max(-1, ...moduleIds.map((id) => order.get(id) ?? -1)) === -1
      ? modules.length - 1
      : Math.max(...moduleIds.map((id) => order.get(id) ?? -1));
  const steps: PathStep[] = modules.flatMap((m, index): PathStep[] => [
    { kind: "module", ...m },
    ...tests
      .filter((test) => placeOf(test.moduleIds) === index)
      .map(
        ({ id, title, titleTr, bestPercent, passed, kind }): PathTestStep => ({
          kind: "test",
          testKind: kind === "TOPIC_TEST" ? "topic" : "section",
          id,
          title,
          titleTr,
          bestPercent,
          passed,
        }),
      ),
  ]);
  const mocks = exams
    .filter((e) => e.kind === "MOCK")
    .map(({ id, title, titleTr, bestPercent, passed }) => ({ id, title, titleTr, bestPercent, passed }));
  const nextStep = steps.find((s) => (s.kind === "module" ? !s.completed : !s.passed));
  const nextMock = mocks.find((m) => m.bestPercent === null);
  return { steps, mocks, nextId: nextStep?.id ?? nextMock?.id ?? null };
}

/** The recommended next step as a link: a module's lesson, or a section test / mock exam page. */
export function nextStepLink(
  courseId: string,
  path: LearningPath,
): { title: string; titleTr: string | null; href: string } | null {
  const step = path.steps.find((s) => s.id === path.nextId);
  if (step) {
    return {
      title: step.title,
      titleTr: step.titleTr ?? null,
      href: step.kind === "module" ? `/courses/${courseId}/modules/${step.id}` : `/mock-exams/${step.id}`,
    };
  }
  const mock = path.mocks.find((m) => m.id === path.nextId);
  return mock ? { title: mock.title, titleTr: mock.titleTr ?? null, href: `/mock-exams/${mock.id}` } : null;
}
