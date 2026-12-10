"use client";

// Client component: walks through the questions, sends each answer for server marking, keeps the session score.
import { CheckCircle2Icon, XCircleIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Markdown } from "@/components/Markdown";
import { MistakeNotes } from "@/components/MistakeNotes";
import { englishIf, MarkdownTranslation, Original, Translation } from "@/components/Translation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { answerQuestionAction } from "@/features/practice/actions";
import type { AnswerFeedback, PracticeQuestion } from "@/features/practice/schema";
import { optionTranslation, translationOf } from "@/lib/content-locale";
import { optionLabel } from "@/lib/option-label";
import { cn } from "@/lib/utils";

type Props = { questions: PracticeQuestion[]; backHref: string };

export function PracticeSession({ questions, backHref }: Props): React.JSX.Element {
  const t = useTranslations("practice");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [number, setNumber] = useState("");
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const question = questions[index];

  if (questions.length === 0 || !question) {
    return <p className="text-muted-foreground">{t("noQuestions")}</p>;
  }

  const label = (text: string): string => optionLabel(question.type, text, { true: t("true"), false: t("false") });
  const answered = question.type === "NUMBER" ? number.trim() !== "" : selected.length > 0;
  const last = index === questions.length - 1;
  // FEAT-11: English is the main text; the translation in the interface language sits under it.
  const tr = question.translation;
  const optionTr = (id: string, text: string): string | null => optionTranslation(tr, id, text);

  function check(): void {
    startTransition(async () => {
      const result = await answerQuestionAction(question?.id, {
        optionIds: selected,
        number: question?.type === "NUMBER" ? number : null,
      });
      if (!result.success || !result.data) {
        toast.error(t(`errors.${result.error ?? "generic"}`));
        return;
      }
      setFeedback(result.data);
      if (result.data.isCorrect) setScore((value) => value + 1);
    });
  }

  function next(): void {
    if (last) {
      setDone(true);
      return;
    }
    setIndex(index + 1);
    setSelected([]);
    setNumber("");
    setFeedback(null);
  }

  function restart(): void {
    setIndex(0);
    setSelected([]);
    setNumber("");
    setFeedback(null);
    setScore(0);
    setDone(false);
  }

  if (done) {
    return (
      <section
        className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-6 md:p-8"
        aria-live="polite"
      >
        <h2 className="font-heading text-2xl font-semibold">{t("summaryTitle")}</h2>
        <p className="text-4xl font-semibold tabular-nums">
          {t("summary", { correct: score, total: questions.length })}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button type="button" className="h-11 px-5" onClick={restart}>
            {t("again")}
          </Button>
          <Button asChild variant="outline" className="h-11 px-5">
            <Link href={backHref}>{t("backToModule")}</Link>
          </Button>
        </div>
      </section>
    );
  }

  const correctText =
    feedback && question.type === "NUMBER"
      ? (feedback.numberAnswer ?? "")
      : question.options
          .filter((option) => feedback?.correctOptionIds.includes(option.id))
          .map((option) => label(option.text))
          .join(", ");
  // FEAT-11: the translation of the correct options, when every one of them has one.
  const correctOptions = question.options.filter((option) => feedback?.correctOptionIds.includes(option.id));
  const correctTr =
    question.type !== "NUMBER" && correctOptions.length > 0 && correctOptions.every((o) => optionTr(o.id, o.text))
      ? correctOptions.map((o) => optionTr(o.id, o.text)).join(", ")
      : null;

  return (
    <section className="flex max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-sm text-muted-foreground">
          {t("progress", { number: index + 1, total: questions.length })}
        </span>
        <Progress value={(index / questions.length) * 100} aria-hidden="true" />
      </div>
      {question.case ? (
        <details open className="rounded-lg border border-border bg-muted/40 p-4">
          <summary className="min-h-11 cursor-pointer font-semibold">
            {t("caseLabel", { title: question.case.title })}
            <Translation text={translationOf(question.case.title, tr?.case?.title)} />
          </summary>
          <div className="mt-3">
            <div lang={englishIf(tr?.case)}>
              <Markdown source={question.case.scenario} />
            </div>
            <MarkdownTranslation source={translationOf(question.case.scenario, tr?.case?.scenario)} />
          </div>
        </details>
      ) : null}
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 md:p-6">
        <div>
          <p lang={englishIf(tr)} className="whitespace-pre-line text-lg leading-relaxed">
            {question.prompt}
          </p>
          <Translation text={translationOf(question.prompt, tr?.prompt)} className="mt-2 text-base" />
        </div>

        {question.type === "NUMBER" ? (
          <Field className="max-w-xs">
            <FieldLabel htmlFor="practice-number">{t("yourAnswer")}</FieldLabel>
            <Input
              id="practice-number"
              inputMode="decimal"
              autoComplete="off"
              className="h-11 text-base"
              value={number}
              disabled={feedback !== null}
              onChange={(event) => setNumber(event.target.value)}
            />
          </Field>
        ) : question.type === "MULTIPLE" ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm text-muted-foreground">{t("chooseMany")}</legend>
            {question.options.map((option) => (
              <label key={option.id} className={optionClass(option.id, selected, feedback)}>
                <Checkbox
                  checked={selected.includes(option.id)}
                  disabled={feedback !== null}
                  onCheckedChange={(checked) =>
                    setSelected(checked === true ? [...selected, option.id] : selected.filter((id) => id !== option.id))
                  }
                />
                <span>
                  <Original text={option.text} translated={optionTr(option.id, option.text)} />
                  <Translation text={optionTr(option.id, option.text)} />
                </span>
              </label>
            ))}
          </fieldset>
        ) : (
          <RadioGroup
            aria-label={t("chooseOne")}
            value={selected[0] ?? ""}
            onValueChange={(value) => setSelected([value])}
            disabled={feedback !== null}
            className="flex flex-col gap-2"
          >
            {question.options.map((option) => (
              <label key={option.id} className={optionClass(option.id, selected, feedback)}>
                <RadioGroupItem value={option.id} />
                <span>
                  {label(option.text)}
                  <Translation text={optionTr(option.id, option.text)} />
                </span>
              </label>
            ))}
          </RadioGroup>
        )}

        {feedback ? (
          <div
            role="status"
            className={cn(
              "flex flex-col gap-1 rounded-md border p-4",
              feedback.isCorrect ? "border-success/40 bg-success/10" : "border-destructive/40 bg-destructive/10",
            )}
          >
            <p className="flex items-center gap-2 font-semibold">
              {feedback.isCorrect ? (
                <CheckCircle2Icon className="size-5 text-success" aria-hidden="true" />
              ) : (
                <XCircleIcon className="size-5 text-destructive" aria-hidden="true" />
              )}
              {feedback.isCorrect ? t("correct") : t("incorrect")}
            </p>
            {!feedback.isCorrect ? <MistakeNotes title={t("whyWrong")} notes={feedback.mistakes} /> : null}
            {!feedback.isCorrect ? (
              <p>
                {t("correctAnswer", { answer: correctText })}
                <Translation text={correctTr} />
              </p>
            ) : null}
            {feedback.explanation ? (
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">{t("explanation")}: </span>
                <Original text={feedback.explanation} translated={feedback.explanationTr} />
                <Translation text={feedback.explanationTr} />
              </p>
            ) : null}
          </div>
        ) : null}

        <div>
          {feedback ? (
            <Button type="button" className="h-11 px-5" onClick={next}>
              {last ? t("finish") : t("next")}
            </Button>
          ) : (
            <Button type="button" className="h-11 px-5" disabled={!answered || pending} onClick={check}>
              {pending ? t("checking") : t("check")}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

function optionClass(id: string, selected: string[], feedback: AnswerFeedback | null): string {
  const isCorrect = feedback?.correctOptionIds.includes(id) ?? false;
  const isWrongPick = feedback !== null && selected.includes(id) && !isCorrect;
  return cn(
    "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2",
    feedback && isCorrect
      ? "border-success bg-success/10"
      : isWrongPick
        ? "border-destructive bg-destructive/10"
        : "border-border",
    !feedback && selected.includes(id) ? "border-primary" : null,
  );
}
