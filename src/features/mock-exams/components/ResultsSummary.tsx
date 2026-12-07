import { getTranslations } from "next-intl/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatClock, percentOf, type AttemptResult } from "@/features/mock-exams/schema";

export async function ResultsSummary({ result }: { result: AttemptResult }): Promise<React.JSX.Element> {
  const t = await getTranslations("mockExams.results");
  return (
    <section className="flex flex-col gap-5 rounded-lg border border-border bg-card p-5 md:p-6" aria-live="polite">
      <div className="flex flex-wrap items-center gap-4">
        <p className="font-heading text-3xl font-semibold tabular-nums">
          {t("score", { score: result.score, total: result.total, percent: result.percent })}
        </p>
        {result.pendingWritten === 0 ? (
          <Badge variant={result.passed ? "default" : "destructive"} className="text-sm">
            {result.passed ? t("passed") : t("failed")}
          </Badge>
        ) : null}
      </div>
      <p className="text-muted-foreground">
        {t("passMark", { pass: result.passPercent })} · {t("timeTaken", { time: formatClock(result.durationSeconds) })}
      </p>
      {result.pendingWritten > 0 ? (
        <Alert>
          <AlertDescription>{t("provisional", { count: result.pendingWritten })}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-col gap-3">
        <h2 className="font-semibold">{t("sections")}</h2>
        {result.sections.map((s) => (
          <div key={s.section} className="grid grid-cols-3 items-center gap-4 sm:grid-cols-6">
            <span className="text-sm font-medium">{t("section", { section: s.section })}</span>
            <Progress
              value={percentOf(s.score, s.total)}
              className="col-span-1 sm:col-span-4"
              aria-label={`${t("section", { section: s.section })}: ${percentOf(s.score, s.total)}%`}
            />
            <span className="text-right text-sm tabular-nums">
              {t("sectionScore", { score: s.score, total: s.total })}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
