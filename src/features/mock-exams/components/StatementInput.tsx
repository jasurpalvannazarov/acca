"use client";

// Client component: FEAT-13 — a statement part answered in a pro forma, one figure per line (as in the ACCA exam).
import { useTranslations } from "next-intl";
import { Original, Translation } from "@/components/Translation";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StatementView } from "@/features/mock-exams/schema";

type Props = {
  questionId: string;
  statements: StatementView[];
  rows: string[];
  onChange: (rows: string[]) => void;
};

export function StatementInput({ questionId, statements, rows, onChange }: Props): React.JSX.Element {
  const t = useTranslations("mockExams.exam");
  // The first line number of each statement (answers are stored as one list of lines).
  const starts = statements.map((_, s) => statements.slice(0, s).reduce((sum, st) => sum + st.lines.length, 0));
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">{t("statementHint")}</p>
      {statements.map((statement, s) => (
        <section key={`${questionId}-${s}`} className="flex flex-col gap-2">
          <h3 className="font-semibold">
            <Original text={statement.title} translated={statement.titleTr} />
            <Translation text={statement.titleTr} />
          </h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("statementLine")}</TableHead>
                <TableHead className="w-40 text-right">$</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {statement.lines.map((line, k) => {
                const i = (starts[s] ?? 0) + k;
                const id = `${questionId}-line-${i}`;
                return (
                  <TableRow key={id}>
                    <TableCell className="whitespace-normal">
                      <label htmlFor={id}>
                        <Original text={line.label} translated={line.labelTr} />
                        <Translation text={line.labelTr} />
                      </label>
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        id={id}
                        inputMode="decimal"
                        autoComplete="off"
                        className="h-11 text-right text-base tabular-nums"
                        value={rows[i] ?? ""}
                        onChange={(event) => {
                          const next = [...rows];
                          next[i] = event.target.value;
                          onChange(Array.from(next, (v) => v ?? ""));
                        }}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      ))}
    </div>
  );
}
