"use client";

// Client component: one exam question with the input its type needs (no marking here — the server marks on submit).
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import type { ExamQuestion, SavedAnswer } from "@/features/mock-exams/schema";
import { optionLabel } from "@/lib/option-label";
import { cn } from "@/lib/utils";

type Props = {
  question: ExamQuestion;
  answer: SavedAnswer;
  total: number;
  onChange: (next: SavedAnswer, immediate: boolean) => void;
};

const optionClass = (selected: boolean): string =>
  cn(
    "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2",
    selected ? "border-foreground/40 bg-muted" : "border-border",
  );

export function ExamQuestionView({ question: shown, answer, total, onChange }: Props): React.JSX.Element {
  const t = useTranslations("mockExams.exam");
  // FEAT-11: the EN toggle shows the English original; option ids (and so the answer) are the same.
  const [showOriginal, setShowOriginal] = useState(false);
  const question =
    showOriginal && shown.original
      ? {
          ...shown,
          ...shown.original,
          case: shown.case && shown.original.case ? { ...shown.case, ...shown.original.case } : shown.case,
        }
      : shown;
  const label = (text: string): string => optionLabel(question.type, text, { true: t("true"), false: t("false") });
  const inputId = `answer-${question.id}`;

  const input =
    question.type === "NUMBER" ? (
      <Field className="max-w-xs">
        <FieldLabel htmlFor={inputId}>{t("yourAnswer")}</FieldLabel>
        <Input
          id={inputId}
          inputMode="decimal"
          autoComplete="off"
          className="h-11 text-base"
          value={answer.number ?? ""}
          onChange={(event) => onChange({ ...answer, number: event.target.value }, false)}
        />
      </Field>
    ) : question.type === "WRITTEN" ? (
      <Field>
        <FieldLabel htmlFor={inputId}>{t("writtenLabel")}</FieldLabel>
        <Textarea
          id={inputId}
          rows={12}
          className="text-base"
          value={answer.text ?? ""}
          onChange={(event) => onChange({ ...answer, text: event.target.value }, false)}
        />
        <FieldDescription>{t("writtenHint")}</FieldDescription>
      </Field>
    ) : question.type === "MULTIPLE" ? (
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm text-muted-foreground">{t("chooseMany")}</legend>
        {question.options.map((option) => {
          const selected = answer.optionIds.includes(option.id);
          return (
            <label key={option.id} className={optionClass(selected)}>
              <Checkbox
                checked={selected}
                onCheckedChange={(checked) =>
                  onChange(
                    {
                      ...answer,
                      optionIds:
                        checked === true
                          ? [...answer.optionIds, option.id]
                          : answer.optionIds.filter((id) => id !== option.id),
                    },
                    true,
                  )
                }
              />
              <span>{option.text}</span>
            </label>
          );
        })}
      </fieldset>
    ) : (
      <RadioGroup
        aria-label={t("chooseOne")}
        value={answer.optionIds[0] ?? ""}
        onValueChange={(value) => onChange({ ...answer, optionIds: [value] }, true)}
        className="flex flex-col gap-2"
      >
        {question.options.map((option) => (
          <label key={option.id} className={optionClass(answer.optionIds[0] === option.id)}>
            <RadioGroupItem value={option.id} />
            <span>{label(option.text)}</span>
          </label>
        ))}
      </RadioGroup>
    );

  return (
    <div className={cn("grid gap-5", question.case ? "lg:grid-cols-2" : null)}>
      {question.case ? (
        <section className="rounded-lg border border-border bg-muted/40 p-4 lg:max-h-screen lg:overflow-y-auto">
          <h2 className="mb-3 font-semibold">{t("case", { title: question.case.title })}</h2>
          <Markdown source={question.case.scenario} />
        </section>
      ) : null}
      <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-muted-foreground">
          <span>
            {t("sectionLabel", { section: question.section })} · {t("questionOf", { number: question.number, total })}
          </span>
          <span className="font-medium text-foreground">{t("marks", { count: question.marks })}</span>
        </div>
        {shown.original ? (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 min-w-11"
              aria-pressed={showOriginal}
              onClick={() => setShowOriginal(!showOriginal)}
            >
              {showOriginal ? t("showTranslation") : t("showOriginal")}
            </Button>
          </div>
        ) : null}
        <p className="whitespace-pre-line text-lg leading-relaxed">{question.prompt}</p>
        {input}
      </section>
    </div>
  );
}
