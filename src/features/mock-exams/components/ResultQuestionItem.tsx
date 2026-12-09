import { CheckCircle2Icon, CircleDashedIcon, XCircleIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Markdown } from "@/components/Markdown";
import { MistakeNotes } from "@/components/MistakeNotes";
import { WrittenMarking } from "@/features/mock-exams/components/WrittenMarking";
import type { ResultQuestion } from "@/features/mock-exams/schema";
import { optionLabel } from "@/lib/option-label";
import { cn } from "@/lib/utils";

type Props = { attemptId: string; question: ResultQuestion; showCase: boolean };

export async function ResultQuestionItem({ attemptId, question: q, showCase }: Props): Promise<React.JSX.Element> {
  const t = await getTranslations("mockExams");
  const label = (text: string): string => optionLabel(q.type, text, { true: t("exam.true"), false: t("exam.false") });
  const written = q.type === "WRITTEN";
  const given =
    q.type === "NUMBER"
      ? q.givenNumber
      : q.options
          .filter((o) => o.selected)
          .map((o) => label(o.text))
          .join(", ") || null;
  const correct =
    q.type === "NUMBER"
      ? q.correctNumber
      : q.options
          .filter((o) => o.isCorrect)
          .map((o) => label(o.text))
          .join(", ");
  const status = written ? (q.marked ? "marked" : "pending") : q.isCorrect ? "correct" : "wrong";

  return (
    <li className="flex flex-col gap-4 border-b border-border px-4 py-5 last:border-b-0 md:px-6">
      {showCase && q.case ? (
        <details className="rounded-lg border border-border bg-muted/40 p-4">
          <summary className="min-h-11 cursor-pointer font-semibold">{t("exam.case", { title: q.case.title })}</summary>
          <div className="mt-3">
            <Markdown source={q.case.scenario} />
          </div>
        </details>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="flex items-center gap-2 font-semibold">
          {status === "correct" || status === "marked" ? (
            <CheckCircle2Icon className="size-5 text-success" aria-hidden="true" />
          ) : status === "pending" ? (
            <CircleDashedIcon className="size-5 text-muted-foreground" aria-hidden="true" />
          ) : (
            <XCircleIcon className="size-5 text-destructive" aria-hidden="true" />
          )}
          {t("exam.goTo", { number: q.number })}
          {written ? (
            <span className="font-normal text-muted-foreground">
              · {q.marked ? t("results.marked") : t("results.notMarked")}
            </span>
          ) : null}
        </p>
        <span className="tabular-nums text-muted-foreground">
          {t("results.points", { points: q.points, marks: q.marks })}
        </span>
      </div>
      <p className="whitespace-pre-line leading-relaxed">{q.prompt}</p>
      {q.original ? (
        <details className="text-sm text-muted-foreground">
          <summary className="min-h-11 cursor-pointer py-2">{t("results.englishOriginal")}</summary>
          <p className="whitespace-pre-line" lang="en">
            {q.original.prompt}
          </p>
          {q.original.options.length > 0 ? (
            <ul className="mt-2 list-disc pl-5" lang="en">
              {q.original.options.map((o) => (
                <li key={o.id}>{o.text}</li>
              ))}
            </ul>
          ) : null}
        </details>
      ) : null}

      {written ? (
        <>
          {/* Inner blocks are borderless: only correct / incorrect keeps a border (BUG-04-c). */}
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">{t("exam.writtenLabel")}</p>
            <p className="whitespace-pre-line">{q.text?.trim() ? q.text : t("results.noAnswer")}</p>
          </div>
          {q.modelAnswer ? (
            <div className="border-l-2 border-border pl-4">
              <p className="mb-2 text-sm font-medium text-muted-foreground">{t("results.modelAnswer")}</p>
              <Markdown source={q.modelAnswer} />
            </div>
          ) : null}
          {q.text?.trim() && q.guide.length > 0 ? (
            <WrittenMarking
              attemptId={attemptId}
              questionId={q.id}
              guide={q.guide}
              awarded={q.awarded}
              marks={q.marks}
            />
          ) : null}
        </>
      ) : (
        <div
          className={cn(
            "flex flex-col gap-1 rounded-md border p-4",
            q.isCorrect ? "border-success/40 bg-success/10" : "border-destructive/40 bg-destructive/10",
          )}
        >
          <p>{t("results.yourAnswer", { answer: given ?? t("results.noAnswer") })}</p>
          {!q.isCorrect ? <MistakeNotes title={t("results.whyWrong")} notes={q.mistakes} /> : null}
          {!q.isCorrect ? <p>{t("results.correctAnswer", { answer: correct ?? "" })}</p> : null}
          {q.explanation ? (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">{t("results.explanation")}: </span>
              {q.explanation}
            </p>
          ) : null}
        </div>
      )}
    </li>
  );
}
