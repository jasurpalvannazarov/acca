import { PencilIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeleteQuestionButton } from "@/features/practice/components/DeleteQuestionButton";
import { DB_TO_TYPE, type QuestionRow } from "@/features/practice/schema";

/** `offset` = rows on earlier pages, so numbers continue across pages. */
type Props = { base: string; questions: QuestionRow[]; offset?: number };

export async function QuestionList({ base, questions, offset = 0 }: Props): Promise<React.JSX.Element> {
  const t = await getTranslations("practice");
  return (
    <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
      {questions.map((question, i) => {
        const index = offset + i;
        const editable = DB_TO_TYPE[question.type] !== undefined && question.caseTitle === null;
        const typeKey = DB_TO_TYPE[question.type] ?? "written";
        return (
          <li key={question.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 px-4 py-3 md:px-6">
            <span className="w-8 pt-0.5 text-sm font-semibold tabular-nums text-muted-foreground">{index + 1}</span>
            <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1.5">
              <p className="line-clamp-2">{question.prompt}</p>
              <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                <Badge variant="secondary">{t(`types.${typeKey}`)}</Badge>
                {question.optionCount > 0 ? <span>{t("optionCount", { count: question.optionCount })}</span> : null}
                {question.caseTitle ? <span>{t("caseLabel", { title: question.caseTitle })}</span> : null}
              </div>
            </div>
            <div className="flex gap-2">
              {editable ? (
                <Button asChild variant="outline" size="icon" className="size-11">
                  <Link href={`${base}/${question.id}/edit`} aria-label={t("editItem", { number: index + 1 })}>
                    <PencilIcon aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
              <DeleteQuestionButton questionId={question.id} number={index + 1} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
