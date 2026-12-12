import { CheckCircle2Icon, CircleIcon, ClipboardCheckIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { ModuleRowActions } from "@/features/courses/components/ModuleRowActions";
import type { LearningPath, PathExam, PathStep, PathTestStep } from "@/features/courses/schema";
import { cn } from "@/lib/utils";
import { Original, Translation } from "@/components/Translation";

type Props = { courseId: string; path: LearningPath };

/** The recommended row gets the accent rule on its left edge (ui.md §1: accent marks the active item; BUG-09-a). */
const nextRow = (isNext: boolean): string | null => (isNext ? "border-l-2 border-l-primary" : null);

/** The course as a path: modules (lesson + practice), a section test after each group, then the course's mocks. */
export async function LearningPathList({ courseId, path }: Props): Promise<React.JSX.Element> {
  const t = await getTranslations("courses");
  const moduleIds = path.steps.flatMap((s) => (s.kind === "module" ? [s.id] : []));
  const examResult = (exam: PathExam): string =>
    exam.bestPercent === null ? t("path.notTaken") : t("path.bestScore", { percent: exam.bestPercent });
  const nextBadge = <Badge variant="secondary">{t("path.nextStep")}</Badge>;

  // FEAT-12: steps grouped by course part (a test belongs to the part of the module before it); no part → one group.
  const groups: { part: number | null; steps: PathStep[] }[] = [];
  let currentPart: number | null = null;
  for (const step of path.steps) {
    if (step.kind === "module") currentPart = step.part ?? null;
    const last = groups[groups.length - 1];
    if (last && last.part === currentPart) last.steps.push(step);
    else groups.push({ part: currentPart, steps: [step] });
  }
  const testLabel = (step: PathTestStep, inPart: boolean): string =>
    step.testKind === "topic" ? t("path.topicTest") : inPart ? t("path.partTest") : t("path.sectionTest");

  const renderStep = (step: PathStep, inPart: boolean): React.JSX.Element => {
    const isNext = step.id === path.nextId;
    if (step.kind === "test") {
      return (
        <li
          key={step.id}
          className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 bg-muted/50 px-4 py-3 md:px-6", nextRow(isNext))}
        >
          <ClipboardCheckIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {testLabel(step, inPart)}
            </span>
            <Link
              href={`/mock-exams/${step.id}`}
              className="inline-flex min-h-11 items-center font-medium hover:underline"
            >
              <Original text={step.title} translated={step.titleTr} />
            </Link>
            <Translation text={step.titleTr} className="mt-0" />
          </div>
          {isNext ? nextBadge : null}
          <span className={cn("text-sm tabular-nums", step.passed ? "text-success" : "text-muted-foreground")}>
            {step.passed ? `${t("path.passedTest")} · ` : null}
            {examResult(step)}
          </span>
        </li>
      );
    }
    const index = moduleIds.indexOf(step.id);
    return (
      <li
        key={step.id}
        className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-6", nextRow(isNext))}
      >
        <span className="w-8 text-sm font-semibold tabular-nums text-muted-foreground">{index + 1}</span>
        <div className="flex min-w-0 flex-1 basis-56 items-start gap-2">
          {step.completed ? (
            <CheckCircle2Icon className="mt-3 size-5 shrink-0 text-success" aria-label={t("path.lessonStudied")} />
          ) : (
            <CircleIcon
              className="mt-3 size-5 shrink-0 text-muted-foreground"
              aria-label={t("path.lessonNotStudied")}
            />
          )}
          <div className="flex min-w-0 flex-col">
            <Link
              href={`/courses/${courseId}/modules/${step.id}`}
              className="inline-flex min-h-11 items-center font-medium hover:underline"
            >
              <Original text={step.title} translated={step.titleTr} />
            </Link>
            <Translation text={step.titleTr} className="mt-0" />
            <span className="text-sm text-muted-foreground">
              {step.accuracy === null
                ? t("path.practiceNotStarted")
                : t("path.practiceAccuracy", { accuracy: step.accuracy })}
            </span>
          </div>
        </div>
        {isNext ? nextBadge : null}
        <ModuleRowActions
          courseId={courseId}
          courseModule={{ id: step.id, title: step.title }}
          isFirst={index === 0}
          isLast={index === moduleIds.length - 1}
        />
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-8">
      {groups.map((group) => {
        const topics = group.steps.flatMap((s) => (s.kind === "module" ? [s] : []));
        const list = (
          <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {group.steps.map((step) => renderStep(step, group.part !== null))}
          </ol>
        );
        if (group.part === null) return <div key={group.steps[0]?.id ?? "path"}>{list}</div>;
        const headingId = `part-${group.part}`;
        return (
          <section key={headingId} aria-labelledby={headingId} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 id={headingId} className="font-heading text-lg font-semibold">
                {t("path.part", { number: group.part })}
              </h3>
              <span className="text-sm tabular-nums text-muted-foreground">
                {t("path.partProgress", {
                  done: topics.filter((s) => s.completed).length,
                  total: topics.length,
                })}
              </span>
            </div>
            {list}
          </section>
        );
      })}

      {path.mocks.length > 0 ? (
        <section aria-labelledby="course-mocks" className="flex flex-col gap-3">
          <h2 id="course-mocks" className="font-heading text-xl font-semibold">
            {t("path.courseMocks")}
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {path.mocks.map((mock) => (
              <li
                key={mock.id}
                className={cn(
                  "flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 md:px-6",
                  nextRow(mock.id === path.nextId),
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    href={`/mock-exams/${mock.id}`}
                    className="inline-flex min-h-11 items-center font-medium hover:underline"
                  >
                    <Original text={mock.title} translated={mock.titleTr} />
                  </Link>
                  <Translation text={mock.titleTr} className="mt-0" />
                </div>
                {mock.id === path.nextId ? nextBadge : null}
                <span className="text-sm tabular-nums text-muted-foreground">{examResult(mock)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
