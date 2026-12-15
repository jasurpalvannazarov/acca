import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Original, Translation } from "@/components/Translation";
import type { StudentResults } from "@/features/admin/schema";

/** A student's finished exams and tests, newest first, each opening its results read-only. */
export async function StudentResultsTable({ data }: { data: StudentResults }): Promise<React.JSX.Element> {
  const [t, format] = await Promise.all([getTranslations("admin"), getFormatter()]);

  if (data.results.length === 0) return <p className="text-muted-foreground">{t("noResults")}</p>;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("exam")}</TableHead>
            <TableHead>{t("date")}</TableHead>
            <TableHead>{t("score")}</TableHead>
            <TableHead>{t("status")}</TableHead>
            <TableHead>
              <span className="sr-only">{t("view")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.results.map((r) => (
            <TableRow key={r.attemptId}>
              <TableCell className="whitespace-normal">
                <Original text={r.title} translated={r.titleTr} />
                <Translation text={r.titleTr} />
              </TableCell>
              <TableCell>
                {format.dateTime(new Date(r.submittedAt), { dateStyle: "medium", timeStyle: "short" })}
              </TableCell>
              <TableCell className="tabular-nums">
                {r.score} / {r.total} · {r.percent}%
              </TableCell>
              <TableCell>
                {r.pending ? (
                  <Badge variant="outline">{t("pending")}</Badge>
                ) : (
                  <Badge
                    variant={r.passed ? "default" : "destructive"}
                    className={r.passed ? "bg-success text-background" : undefined}
                  >
                    {r.passed ? t("passed") : t("failed")}
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-right">
                <Link
                  href={`/admin/users/${data.student.id}/attempts/${r.attemptId}`}
                  className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
                >
                  {t("view")}
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
