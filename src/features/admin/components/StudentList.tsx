import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ResetPasswordDialog } from "@/features/admin/components/ResetPasswordDialog";
import type { StudentRow } from "@/features/admin/schema";

/** The admin's students: name and login, how many exams they finished, the newest result, results and password reset. */
export async function StudentList({ students }: { students: StudentRow[] }): Promise<React.JSX.Element> {
  const [t, format] = await Promise.all([getTranslations("admin"), getFormatter()]);

  if (students.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8">
        <p className="max-w-prose text-muted-foreground">{t("empty")}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("student")}</TableHead>
            <TableHead>{t("finished")}</TableHead>
            <TableHead>{t("lastResult")}</TableHead>
            <TableHead>
              <span className="sr-only">{t("actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.map((student) => (
            <TableRow key={student.id}>
              <TableCell className="whitespace-normal">
                <Link href={`/admin/users/${student.id}`} className="font-semibold hover:underline">
                  {student.name || t("noName")}
                </Link>
                <p className="break-all font-mono text-sm text-muted-foreground">{student.login}</p>
              </TableCell>
              <TableCell className="tabular-nums">{student.finished}</TableCell>
              <TableCell className="whitespace-normal">
                {student.last ? (
                  <>
                    <span className="tabular-nums">
                      {student.last.percent}% ·{" "}
                      {student.last.pending ? t("pending") : student.last.passed ? t("passed") : t("failed")}
                    </span>
                    <p className="text-sm text-muted-foreground">
                      {student.last.title} ·{" "}
                      {format.dateTime(new Date(student.last.submittedAt), { dateStyle: "medium" })}
                    </p>
                  </>
                ) : (
                  <span className="text-muted-foreground">{t("noResults")}</span>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <Link
                    href={`/admin/users/${student.id}`}
                    className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
                  >
                    {t("results")}
                  </Link>
                  <ResetPasswordDialog student={student} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
