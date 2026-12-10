import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Progress } from "@/components/ui/progress";
import type { WeakArea } from "@/features/dashboard/schema";
import { Original, Translation } from "@/components/Translation";

export async function WeakAreas({ areas }: { areas: WeakArea[] }): Promise<React.JSX.Element> {
  const t = await getTranslations("dashboard.weak");
  return (
    <section aria-labelledby="weak-heading" className="flex flex-col gap-3">
      <h2 id="weak-heading" className="font-heading text-xl font-semibold">
        {t("heading")}
      </h2>
      {areas.length === 0 ? (
        <p className="rounded-lg border border-border bg-card p-5 text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {areas.map((area) => (
            <li key={area.moduleId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:px-6">
              <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1.5">
                <span className="font-medium">
                  <Original text={area.moduleTitle} translated={area.moduleTitleTr} />
                  <Translation text={area.moduleTitleTr} />
                </span>
                <span className="text-sm text-muted-foreground">
                  {area.courseTitle} ·{" "}
                  {t("accuracy", { accuracy: area.accuracy, correct: area.correct, total: area.total })}
                </span>
                <Progress
                  value={area.accuracy}
                  className="max-w-xs"
                  aria-label={`${area.moduleTitle}: ${area.accuracy}%`}
                />
              </div>
              <Link
                href={`/courses/${area.courseId}/modules/${area.moduleId}/practice`}
                className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
              >
                {t("practise")}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
