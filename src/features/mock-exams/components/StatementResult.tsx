import { CheckCircle2Icon, XCircleIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Markdown } from "@/components/Markdown";
import { englishIf, MarkdownTranslation, Original, Translation } from "@/components/Translation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StatementResult as Result } from "@/features/mock-exams/schema";

type Props = { statements: Result[]; explanation: string | null; explanationTr: string | null };

/** FEAT-13: a statement part in the results — each line with the figure given, the answer and a tick or cross. */
export async function StatementResult({ statements, explanation, explanationTr }: Props): Promise<React.JSX.Element> {
  const t = await getTranslations("mockExams");
  const format = (n: number): string => n.toLocaleString("en-US");
  return (
    <div className="flex flex-col gap-5">
      {statements.map((statement, s) => (
        <section key={`${statement.title}-${s}`} className="flex flex-col gap-2">
          <h3 className="font-semibold">
            <Original text={statement.title} translated={statement.titleTr} />
            <Translation text={statement.titleTr} />
          </h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("exam.statementLine")}</TableHead>
                <TableHead className="text-right">{t("results.statementGiven")}</TableHead>
                <TableHead className="text-right">{t("results.statementAnswer")}</TableHead>
                <TableHead className="w-10">
                  <span className="sr-only">{t("results.statementAnswer")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {statement.lines.map((line, i) => (
                <TableRow key={`${line.label}-${i}`}>
                  <TableCell className="whitespace-normal">
                    <Original text={line.label} translated={line.labelTr} />
                    <Translation text={line.labelTr} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{line.given.trim() || "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{format(line.answer)}</TableCell>
                  <TableCell>
                    {line.correct ? (
                      <CheckCircle2Icon className="size-5 text-success" aria-label={t("results.correct")} />
                    ) : (
                      <XCircleIcon className="size-5 text-destructive" aria-label={t("results.wrong")} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ))}
      {explanation ? (
        <div className="border-l-2 border-border pl-4">
          <p className="mb-2 text-sm font-medium text-muted-foreground">{t("results.statementWorkings")}</p>
          <div lang={englishIf(explanationTr)}>
            <Markdown source={explanation} />
          </div>
          <MarkdownTranslation source={explanationTr} />
        </div>
      ) : null}
    </div>
  );
}
