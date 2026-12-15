import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { DeleteAttemptButton } from "@/features/mock-exams/components/DeleteAttemptButton";
import { PassBadge } from "@/features/mock-exams/components/PassBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatClock, type AttemptRow } from "@/features/mock-exams/schema";

type Props = { examId: string; attempts: AttemptRow[] };

export async function AttemptHistory({ examId, attempts }: Props): Promise<React.JSX.Element> {
  const [t, format] = await Promise.all([getTranslations("mockExams"), getFormatter()]);

  if (attempts.length === 0) return <p className="text-muted-foreground">{t("detail.noAttempts")}</p>;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("detail.date")}</TableHead>
            <TableHead>{t("detail.score")}</TableHead>
            <TableHead>{t("detail.duration")}</TableHead>
            <TableHead>{t("detail.status")}</TableHead>
            <TableHead>
              <span className="sr-only">{t("detail.view")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {attempts.map((attempt) => {
            const href = `/mock-exams/${examId}/attempts/${attempt.id}`;
            const when = format.dateTime(new Date(attempt.startedAt), { dateStyle: "medium", timeStyle: "short" });
            return (
              <TableRow key={attempt.id}>
                <TableCell>{when}</TableCell>
                <TableCell className="tabular-nums">
                  {attempt.score === null ? "—" : `${attempt.score} / ${attempt.total} · ${attempt.percent ?? 0}%`}
                </TableCell>
                <TableCell className="tabular-nums">
                  {attempt.durationSeconds === null ? "—" : formatClock(attempt.durationSeconds)}
                </TableCell>
                <TableCell>
                  {attempt.inProgress ? (
                    <Badge variant="secondary">{t("detail.inProgress")}</Badge>
                  ) : attempt.pendingWritten > 0 ? (
                    <Badge variant="outline">{t("detail.pending", { count: attempt.pendingWritten })}</Badge>
                  ) : attempt.score !== null ? (
                    <PassBadge
                      passed={attempt.passed === true}
                      passLabel={t("results.passed")}
                      failLabel={t("results.failed")}
                    />
                  ) : null}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={attempt.inProgress ? href : `${href}/results`}
                      className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
                    >
                      {attempt.inProgress ? t("detail.continue") : t("detail.view")}
                    </Link>
                    <DeleteAttemptButton attemptId={attempt.id} when={when} />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
