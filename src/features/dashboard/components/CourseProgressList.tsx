import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Progress } from "@/components/ui/progress";
import type { CourseProgress } from "@/features/dashboard/schema";
import { Original, Translation } from "@/components/Translation";

export async function CourseProgressList({ courses }: { courses: CourseProgress[] }): Promise<React.JSX.Element> {
  const t = await getTranslations("dashboard.progress");
  return (
    <section aria-labelledby="progress-heading" className="flex flex-col gap-3">
      <h2 id="progress-heading" className="font-heading text-xl font-semibold">
        {t("heading")}
      </h2>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {courses.map((course) => (
          <li key={course.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 md:px-6">
            <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1.5">
              <Link
                href={`/courses/${course.id}`}
                className="inline-flex min-h-11 items-center font-semibold hover:underline"
              >
                <Original text={course.title} translated={course.titleTr} />
              </Link>
              <Translation text={course.titleTr} className="-mt-1.5" />
              {course.total > 0 ? (
                <>
                  <span className="text-sm text-muted-foreground">
                    {t("modules", { completed: course.completed, total: course.total, percent: course.percent })}
                  </span>
                  <Progress
                    value={course.percent}
                    className="max-w-sm"
                    aria-label={`${course.title}: ${course.percent}%`}
                  />
                </>
              ) : (
                <span className="text-sm text-muted-foreground">{t("noModules")}</span>
              )}
            </div>
            {course.next ? (
              <Link
                href={course.next.href}
                className="flex min-h-11 max-w-xs items-center gap-2 font-medium text-primary hover:underline"
              >
                <span className="min-w-0">
                  <span className="block truncate">{t("continue", { title: course.next.title })}</span>
                  <Translation text={course.next.titleTr} className="truncate" />
                </span>
                <ArrowRightIcon className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            ) : course.total > 0 ? (
              <span className="text-sm text-muted-foreground">{t("done")}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
