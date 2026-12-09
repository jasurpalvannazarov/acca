"use client";

// Client component: form state for the four question types and the create/update actions.
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createQuestionAction, updateQuestionAction } from "@/features/practice/actions";
import { editableTypes, questionInputSchema, type EditableType, type QuestionInput } from "@/features/practice/schema";

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const EMPTY: QuestionInput = {
  type: "single",
  prompt: "",
  options: ["", ""],
  correct: [],
  numberAnswer: "",
  explanation: "",
};

type Props = { moduleId: string; backHref: string; question?: { id: string; values: QuestionInput } };

export function QuestionForm({ moduleId, backHref, question }: Props): React.JSX.Element {
  const t = useTranslations("practice");
  const tc = useTranslations("common");
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<QuestionInput>({
    resolver: zodResolver(questionInputSchema),
    defaultValues: question?.values ?? EMPTY,
  });
  const { errors, isSubmitting } = form.formState;
  const type = useWatch({ control: form.control, name: "type" });
  const options = useWatch({ control: form.control, name: "options" });
  const correct = useWatch({ control: form.control, name: "correct" });
  const message = (key?: string): string | null => (key ? t(`validation.${key}`) : null);

  function setType(next: EditableType): void {
    form.setValue("type", next);
    form.setValue("correct", []);
    if (next === "multiple" && options.length < 3)
      form.setValue("options", [...options, ...Array(3 - options.length).fill("")]);
  }

  function toggleCorrect(index: number, checked: boolean): void {
    const next = checked ? [...correct, index].sort((a, b) => a - b) : correct.filter((i) => i !== index);
    form.setValue("correct", type === "single" ? [index] : next, { shouldValidate: form.formState.isSubmitted });
  }

  function removeOption(index: number): void {
    form.setValue(
      "options",
      options.filter((_, i) => i !== index),
    );
    form.setValue(
      "correct",
      correct.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i)),
    );
  }

  async function onSubmit(values: QuestionInput): Promise<void> {
    setServerError(null);
    const result = question
      ? await updateQuestionAction(question.id, values)
      : await createQuestionAction(moduleId, values);
    if (!result.success) {
      setServerError(t(`errors.${result.error ?? "generic"}`));
      return;
    }
    toast.success(question ? t("saved") : t("created"));
    router.push(backHref);
    router.refresh();
  }

  const optionErrors = Array.isArray(errors.options) ? errors.options : [];

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex max-w-3xl flex-col gap-6">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="question-type">{t("typeLabel")}</FieldLabel>
          <Select
            value={type}
            onValueChange={(value) => {
              const next = editableTypes.find((candidate) => candidate === value);
              if (next) setType(next);
            }}
          >
            <SelectTrigger id="question-type" className="w-full max-w-xs text-base data-[size=default]:h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {editableTypes.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`types.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field data-invalid={Boolean(errors.prompt)}>
          <FieldLabel htmlFor="question-prompt">{t("promptLabel")}</FieldLabel>
          <Textarea
            id="question-prompt"
            rows={4}
            className="text-base"
            aria-invalid={Boolean(errors.prompt)}
            {...form.register("prompt")}
          />
          <FieldError>{message(errors.prompt?.message)}</FieldError>
        </Field>

        {type === "single" || type === "multiple" ? (
          <FieldSet>
            <FieldLegend>{t("optionsLabel")}</FieldLegend>
            <RadioGroup
              value={type === "single" && correct[0] !== undefined ? String(correct[0]) : ""}
              onValueChange={(value) => toggleCorrect(Number(value), true)}
              className="flex flex-col gap-3"
            >
              {options.map((_, index) => (
                <div key={index} className="flex flex-wrap items-center gap-3">
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    {type === "single" ? (
                      <RadioGroupItem value={String(index)} aria-label={`${t("correctLabel")}: ${LETTERS[index]}`} />
                    ) : (
                      <Checkbox
                        checked={correct.includes(index)}
                        onCheckedChange={(checked) => toggleCorrect(index, checked === true)}
                        aria-label={`${t("correctLabel")}: ${LETTERS[index]}`}
                      />
                    )}
                    <span className="w-4 font-semibold">{LETTERS[index]}</span>
                  </label>
                  <Input
                    className="h-11 min-w-0 flex-1 basis-56 text-base"
                    aria-label={t("optionLabel", { letter: LETTERS[index] ?? "" })}
                    aria-invalid={Boolean(optionErrors[index])}
                    {...form.register(`options.${index}`)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-11"
                    aria-label={t("removeOption", { letter: LETTERS[index] ?? "" })}
                    disabled={options.length <= (type === "single" ? 2 : 3)}
                    onClick={() => removeOption(index)}
                  >
                    <XIcon aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </RadioGroup>
            {options.length < 6 ? (
              <Button
                type="button"
                variant="outline"
                className="h-11 self-start"
                onClick={() => form.setValue("options", [...options, ""])}
              >
                <PlusIcon aria-hidden="true" />
                {t("addOption")}
              </Button>
            ) : null}
            <FieldError>
              {message(
                errors.options?.root?.message ??
                  errors.options?.message ??
                  optionErrors.find(Boolean)?.message ??
                  errors.correct?.message,
              )}
            </FieldError>
          </FieldSet>
        ) : null}

        {type === "truefalse" ? (
          <FieldSet>
            <FieldLegend>{t("trueFalseLabel")}</FieldLegend>
            <RadioGroup
              value={correct[0] !== undefined ? String(correct[0]) : ""}
              onValueChange={(value) =>
                form.setValue("correct", [Number(value)], { shouldValidate: form.formState.isSubmitted })
              }
              className="flex flex-wrap gap-6"
            >
              {[t("true"), t("false")].map((label, index) => (
                <label key={label} className="flex min-h-11 items-center gap-2">
                  <RadioGroupItem value={String(index)} />
                  {label}
                </label>
              ))}
            </RadioGroup>
            <FieldError>{message(errors.correct?.message)}</FieldError>
          </FieldSet>
        ) : null}

        {type === "number" ? (
          <Field data-invalid={Boolean(errors.numberAnswer)}>
            <FieldLabel htmlFor="question-number">{t("numberAnswerLabel")}</FieldLabel>
            <Input
              id="question-number"
              inputMode="decimal"
              className="h-11 max-w-xs text-base"
              aria-invalid={Boolean(errors.numberAnswer)}
              {...form.register("numberAnswer")}
            />
            {errors.numberAnswer ? (
              <FieldError>{message(errors.numberAnswer.message)}</FieldError>
            ) : (
              <FieldDescription>{t("numberAnswerHint")}</FieldDescription>
            )}
          </Field>
        ) : null}

        <Field data-invalid={Boolean(errors.explanation)}>
          <FieldLabel htmlFor="question-explanation">{t("explanationLabel")}</FieldLabel>
          <Textarea id="question-explanation" rows={3} className="text-base" {...form.register("explanation")} />
          {errors.explanation ? (
            <FieldError>{message(errors.explanation.message)}</FieldError>
          ) : (
            <FieldDescription>{t("explanationHint")}</FieldDescription>
          )}
        </Field>
      </FieldGroup>
      {serverError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="h-11 px-5" disabled={isSubmitting}>
          {isSubmitting ? t("saving") : question ? t("save") : t("create")}
        </Button>
        <Button asChild variant="outline" className="h-11 px-5">
          <Link href={backHref}>{tc("cancel")}</Link>
        </Button>
      </div>
    </form>
  );
}
