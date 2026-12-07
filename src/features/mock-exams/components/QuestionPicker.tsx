"use client";

// Client component: checklists of the course's single questions and whole cases for a hand-picked exam.
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import type { CourseBank } from "@/features/mock-exams/schema";

type Selection = { questionIds: string[]; caseIds: string[] };
type Props = Selection & { bank: CourseBank; onChange: (next: Selection) => void };

function toggle(list: string[], id: string, checked: boolean): string[] {
  return checked ? [...list, id] : list.filter((item) => item !== id);
}

export function QuestionPicker({ bank, questionIds, caseIds, onChange }: Props): React.JSX.Element {
  const t = useTranslations("mockExams.form");
  const modules = [...new Set(bank.questions.map((q) => q.moduleTitle))];

  return (
    <div className="flex flex-col gap-6">
      {bank.questions.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-semibold">{t("singlesHeading")}</h3>
            <span className="text-sm text-muted-foreground">{t("selected", { count: questionIds.length })}</span>
          </div>
          <div className="max-h-96 overflow-y-auto rounded-md border border-border">
            {modules.map((moduleTitle) => (
              <div key={moduleTitle}>
                <p className="sticky top-0 border-b border-border bg-muted px-3 py-2 text-sm font-medium">
                  {moduleTitle}
                </p>
                {bank.questions
                  .filter((q) => q.moduleTitle === moduleTitle)
                  .map((q) => (
                    <label
                      key={q.id}
                      className="flex min-h-11 cursor-pointer items-start gap-3 border-b border-border px-3 py-2 last:border-b-0"
                    >
                      <Checkbox
                        className="mt-0.5"
                        checked={questionIds.includes(q.id)}
                        onCheckedChange={(checked) =>
                          onChange({ questionIds: toggle(questionIds, q.id, checked === true), caseIds })
                        }
                      />
                      <span className="line-clamp-2 text-sm">{q.prompt}</span>
                    </label>
                  ))}
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {bank.cases.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-semibold">{t("casesHeading")}</h3>
            <span className="text-sm text-muted-foreground">{t("selected", { count: caseIds.length })}</span>
          </div>
          <div className="max-h-96 overflow-y-auto rounded-md border border-border">
            {bank.cases.map((c) => (
              <label
                key={c.id}
                className="flex min-h-11 cursor-pointer items-start gap-3 border-b border-border px-3 py-2 last:border-b-0"
              >
                <Checkbox
                  className="mt-0.5"
                  checked={caseIds.includes(c.id)}
                  onCheckedChange={(checked) =>
                    onChange({ questionIds, caseIds: toggle(caseIds, c.id, checked === true) })
                  }
                />
                <span className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-medium">{c.title}</span>
                  <span className="text-muted-foreground">
                    {c.moduleTitle} · {t("caseMeta", { parts: c.partCount, marks: c.marks })}
                  </span>
                  {c.written ? <Badge variant="secondary">{t("writtenBadge")}</Badge> : null}
                </span>
              </label>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
