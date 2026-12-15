import { CheckCircle2Icon, CircleDashedIcon, XCircleIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Markdown } from "@/components/Markdown";
import { MistakeNotes } from "@/components/MistakeNotes";
import { englishIf, MarkdownTranslation, Original, Translation } from "@/components/Translation";
import { StatementResult } from "@/features/mock-exams/components/StatementResult";
import { WrittenMarking } from "@/features/mock-exams/components/WrittenMarking";
import type { ResultQuestion } from "@/features/mock-exams/schema";
import { translationOf } from "@/lib/content-locale";
import { optionLabel } from "@/lib/option-label";
import { cn } from "@/lib/utils";

/** `readOnly`: the admin looking at a student's result (FEAT-14) — no self-marking controls. */
type Props = { attemptId: string; question: ResultQuestion; showCase: boolean; readOnly?: boolean };

export async function ResultQuestionItem({
  attemptId,
  question: q,
  showCase,
  readOnly = false,
}: Props): Promise<React.JSX.Element> {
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
  // FEAT-11: the translation of the chosen / correct options, when every one of them has one.
  const translated = (options: ResultQuestion["options"]): string | null =>
    options.length > 0 && options.every((o) => o.textTr) ? options.map((o) => o.textTr).join(", ") : null;
  const givenTr = q.type === "NUMBER" ? null : translated(q.options.filter((o) => o.selected));
  const correctTr = q.type === "NUMBER" ? null : translated(q.options.filter((o) => o.isCorrect));
  const tr = q.translation;
  const status = written ? (q.marked ? "marked" : "pending") : q.isCorrect ? "correct" : "wrong";

  return (
    <li className="flex flex-col gap-4 border-b border-border px-4 py-5 last:border-b-0 md:px-6">
      {showCase && q.case ? (
        <details className="rounded-lg border border-border bg-muted/40 p-4">
          <summary className="min-h-11 cursor-pointer font-semibold">
            {t("exam.case", { title: q.case.title })}
            <Translation text={translationOf(q.case.title, tr?.case?.title)} />
          </summary>
          <div className="mt-3">
            <div lang={englishIf(tr?.case)}>
              <Markdown source={q.case.scenario} />
            </div>
            <MarkdownTranslation source={translationOf(q.case.scenario, tr?.case?.scenario)} />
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
          {q.part ? ` (${q.part})` : null}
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
      <div>
        <p lang={englishIf(tr)} className="whitespace-pre-line leading-relaxed">
          {q.prompt}
        </p>
        <Translation text={translationOf(q.prompt, tr?.prompt)} className="mt-1" />
      </div>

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
              <div lang={englishIf(q.modelAnswerTr)}>
                <Markdown source={q.modelAnswer} />
              </div>
              <MarkdownTranslation source={q.modelAnswerTr} />
            </div>
          ) : null}
          {!readOnly && q.text?.trim() && q.guide.length > 0 ? (
            <WrittenMarking
              attemptId={attemptId}
              questionId={q.id}
              guide={q.guide}
              guideTr={q.guideTr}
              awarded={q.awarded}
              marks={q.marks}
            />
          ) : null}
        </>
      ) : q.type === "PROFORMA" && q.statements ? (
        <StatementResult statements={q.statements} explanation={q.explanation} explanationTr={q.explanationTr} />
      ) : (
        <div
          className={cn(
            "flex flex-col gap-1 rounded-md border p-4",
            q.isCorrect ? "border-success/40 bg-success/10" : "border-destructive/40 bg-destructive/10",
          )}
        >
          <p>
            {t("results.yourAnswer", { answer: given ?? t("results.noAnswer") })}
            <Translation text={givenTr} />
          </p>
          {!q.isCorrect ? <MistakeNotes title={t("results.whyWrong")} notes={q.mistakes} /> : null}
          {!q.isCorrect ? (
            <p>
              {t("results.correctAnswer", { answer: correct ?? "" })}
              <Translation text={correctTr} />
            </p>
          ) : null}
          {q.explanation ? (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">{t("results.explanation")}: </span>
              <Original text={q.explanation} translated={q.explanationTr} />
              <Translation text={q.explanationTr} />
            </p>
          ) : null}
        </div>
      )}
    </li>
  );
}
