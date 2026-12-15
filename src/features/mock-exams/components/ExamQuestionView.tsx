"use client";

// Client component: one exam question with the input its type needs (no marking here — the server marks on submit).
import { useTranslations } from "next-intl";
import { Markdown } from "@/components/Markdown";
import { englishIf, MarkdownTranslation, Original, Translation } from "@/components/Translation";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import type { ExamQuestion, SavedAnswer } from "@/features/mock-exams/schema";
import { optionTranslation, translationOf } from "@/lib/content-locale";
import { StatementInput } from "@/features/mock-exams/components/StatementInput";
import { optionLabel } from "@/lib/option-label";
import { cn } from "@/lib/utils";

type Props = {
  question: ExamQuestion;
  answer: SavedAnswer;
  total: number;
  onChange: (next: SavedAnswer, immediate: boolean) => void;
  /** False for the parts of a multi-task case: the screen shows the case once, beside all its parts. */
  showCase?: boolean;
};

/** The case scenario panel (English with the translation under it). */
export function CasePanel({ question }: { question: ExamQuestion }): React.JSX.Element | null {
  const t = useTranslations("mockExams.exam");
  if (!question.case) return null;
  const tr = question.translation;
  return (
    <section className="rounded-lg border border-border bg-muted/40 p-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
      <h2 className="mb-3 font-semibold">
        {t("case", { title: question.case.title })}
        <Translation text={translationOf(question.case.title, tr?.case?.title)} />
      </h2>
      <div lang={englishIf(tr?.case)}>
        <Markdown source={question.case.scenario} />
      </div>
      <MarkdownTranslation source={translationOf(question.case.scenario, tr?.case?.scenario)} />
    </section>
  );
}

const optionClass = (selected: boolean): string =>
  cn(
    "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2",
    selected ? "border-foreground/40 bg-muted" : "border-border",
  );

export function ExamQuestionView({ question, answer, total, onChange, showCase = true }: Props): React.JSX.Element {
  const t = useTranslations("mockExams.exam");
  // FEAT-11: English is the main text; the translation in the interface language sits under it.
  const tr = question.translation;
  const optionTr = (id: string, text: string): string | null => optionTranslation(tr, id, text);
  const label = (text: string): string => optionLabel(question.type, text, { true: t("true"), false: t("false") });
  const inputId = `answer-${question.id}`;

  const input =
    question.type === "PROFORMA" && question.statements ? (
      <StatementInput
        questionId={question.id}
        statements={question.statements}
        rows={answer.rows}
        onChange={(rows) => onChange({ ...answer, rows }, false)}
      />
    ) : question.type === "NUMBER" ? (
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
              <span>
                <Original text={option.text} translated={optionTr(option.id, option.text)} />
                <Translation text={optionTr(option.id, option.text)} />
              </span>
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
            <span>
              {label(option.text)}
              <Translation text={optionTr(option.id, option.text)} />
            </span>
          </label>
        ))}
      </RadioGroup>
    );

  return (
    <div className={cn("grid gap-5", showCase && question.case ? "lg:grid-cols-2" : null)}>
      {showCase ? <CasePanel question={question} /> : null}
      <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-muted-foreground">
          <span>
            {t("sectionLabel", { section: question.section })} · {t("questionOf", { number: question.number, total })}
            {question.part ? ` · (${question.part})` : null}
          </span>
          <span className="font-medium text-foreground">{t("marks", { count: question.marks })}</span>
        </div>
        <div>
          <p lang={englishIf(tr)} className="whitespace-pre-line text-lg leading-relaxed">
            {question.prompt}
          </p>
          <Translation text={translationOf(question.prompt, tr?.prompt)} className="mt-2 text-base" />
        </div>
        {input}
      </section>
    </div>
  );
}
