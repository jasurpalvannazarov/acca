import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { RecentScore } from "@/features/dashboard/schema";
import { cn } from "@/lib/utils";
import { Original, Translation } from "@/components/Translation";

export async function RecentScores({ scores }: { scores: RecentScore[] }): Promise<React.JSX.Element> {
  const [t, format] = await Promise.all([getTranslations("dashboard.scores"), getFormatter()]);
  return (
    <section aria-labelledby="scores-heading" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="scores-heading" className="font-heading text-xl font-semibold">
          {t("heading")}
        </h2>
        <Link
          href="/mock-exams"
          className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline"
        >
          {t("allExams")}
        </Link>
      </div>
      {scores.length === 0 ? (
        <p className="rounded-lg border border-border bg-card p-5 text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("exam")}</TableHead>
                <TableHead>{t("date")}</TableHead>
                <TableHead className="text-right">{t("score")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scores.map((s) => (
                <TableRow key={s.attemptId}>
                  <TableCell>
                    <Link
                      href={`/mock-exams/${s.examId}/attempts/${s.attemptId}/results`}
                      className="inline-flex min-h-11 items-center font-medium hover:underline"
                    >
                      <Original text={s.title} translated={s.titleTr} />
                    </Link>
                    <Translation text={s.titleTr} className="mt-0" />
                  </TableCell>
                  <TableCell>{format.dateTime(new Date(s.submittedAt), { dateStyle: "medium" })}</TableCell>
                  <TableCell
                    className={cn(
                      "text-right tabular-nums",
                      s.pending ? null : s.passed ? "text-success" : "text-destructive",
                    )}
                  >
                    {s.percent}%{s.pending ? ` (${t("notFinal")})` : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
