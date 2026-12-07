"use client";

// Client component: the mock exam form — details, then questions drawn at random or picked from the course bank.
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
import { createMockExamAction, updateMockExamAction } from "@/features/mock-exams/actions";
import { QuestionPicker } from "@/features/mock-exams/components/QuestionPicker";
import { mockExamInputSchema, type CourseBank, type MockExamInput } from "@/features/mock-exams/schema";

type Props = { banks: CourseBank[]; exam?: { id: string; values: MockExamInput; locked: boolean } };

const EMPTY: MockExamInput = {
  title: "",
  courseId: "",
  durationMinutes: 120,
  passPercent: 50,
  mode: "random",
  randomCount: 35,
  randomCases: 2,
  questionIds: [],
  caseIds: [],
};

export function MockExamForm({ banks, exam }: Props): React.JSX.Element {
  const t = useTranslations("mockExams");
  const tc = useTranslations("common");
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const initial = exam?.values ?? { ...EMPTY, courseId: banks.length === 1 ? (banks[0]?.id ?? "") : "" };
  const form = useForm<MockExamInput>({ resolver: zodResolver(mockExamInputSchema), defaultValues: initial });
  const { errors, isSubmitting } = form.formState;
  const [courseId, mode, questionIds, caseIds] = useWatch({
    control: form.control,
    name: ["courseId", "mode", "questionIds", "caseIds"],
  });
  const bank = banks.find((b) => b.id === courseId);
  const locked = exam?.locked ?? false;
  const message = (key?: string): string | null => (key ? t(`validation.${key}`) : null);

  function chooseCourse(id: string): void {
    form.setValue("courseId", id, { shouldValidate: form.formState.isSubmitted });
    form.setValue("questionIds", []);
    form.setValue("caseIds", []);
  }

  async function onSubmit(values: MockExamInput): Promise<void> {
    setServerError(null);
    const result = exam ? await updateMockExamAction(exam.id, values) : await createMockExamAction(values);
    if (!result.success) {
      setServerError(t(`errors.${result.error ?? "generic"}`));
      return;
    }
    toast.success(exam ? t("saved") : t("created"));
    router.push(exam ? `/mock-exams/${exam.id}` : `/mock-exams/${result.data?.id ?? ""}`);
    router.refresh();
  }

  const numberField = (name: "durationMinutes" | "passPercent" | "randomCount" | "randomCases") =>
    form.register(name, { valueAsNumber: true });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex max-w-3xl flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={Boolean(errors.title)}>
          <FieldLabel htmlFor="exam-title">{t("form.titleLabel")}</FieldLabel>
          <Input
            id="exam-title"
            className="h-11 text-base"
            placeholder={t("form.titlePlaceholder")}
            aria-invalid={Boolean(errors.title)}
            {...form.register("title")}
          />
          <FieldError>{message(errors.title?.message)}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.courseId)}>
          <FieldLabel htmlFor="exam-course">{t("form.courseLabel")}</FieldLabel>
          <Select value={courseId} onValueChange={chooseCourse} disabled={locked}>
            <SelectTrigger
              id="exam-course"
              className="w-full max-w-md text-base data-[size=default]:h-11"
              aria-invalid={Boolean(errors.courseId)}
            >
              <SelectValue placeholder={t("form.coursePlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              {banks.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError>{message(errors.courseId?.message)}</FieldError>
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors.durationMinutes)}>
            <FieldLabel htmlFor="exam-duration">{t("form.durationLabel")}</FieldLabel>
            <Input
              id="exam-duration"
              type="number"
              inputMode="numeric"
              min={1}
              max={300}
              className="h-11 text-base"
              {...numberField("durationMinutes")}
            />
            <FieldDescription>{t("form.durationHint")}</FieldDescription>
            <FieldError>{message(errors.durationMinutes?.message)}</FieldError>
          </Field>
          <Field data-invalid={Boolean(errors.passPercent)}>
            <FieldLabel htmlFor="exam-pass">{t("form.passLabel")}</FieldLabel>
            <Input
              id="exam-pass"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              className="h-11 text-base"
              {...numberField("passPercent")}
            />
            <FieldDescription>{t("form.passHint")}</FieldDescription>
            <FieldError>{message(errors.passPercent?.message)}</FieldError>
          </Field>
        </div>

        {locked ? (
          <Alert>
            <AlertDescription>{t("form.locked")}</AlertDescription>
          </Alert>
        ) : bank ? (
          <FieldSet>
            <FieldLegend>{t("form.questionsLegend")}</FieldLegend>
            {bank.questions.length + bank.cases.length === 0 ? (
              <p className="text-muted-foreground">{t("form.emptyBank")}</p>
            ) : (
              <>
                <RadioGroup
                  value={mode}
                  onValueChange={(value) => form.setValue("mode", value === "pick" ? "pick" : "random")}
                  className="flex flex-wrap gap-4"
                >
                  {(["random", "pick"] as const).map((value) => (
                    <label key={value} className="flex min-h-11 items-center gap-2">
                      <RadioGroupItem value={value} />
                      <span>{value === "random" ? t("form.modeRandom") : t("form.modePick")}</span>
                    </label>
                  ))}
                </RadioGroup>
                {mode === "random" ? (
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field data-invalid={Boolean(errors.randomCount)}>
                      <FieldLabel htmlFor="exam-random-count">{t("form.randomCountLabel")}</FieldLabel>
                      <Input
                        id="exam-random-count"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        className="h-11 text-base"
                        {...numberField("randomCount")}
                      />
                      <FieldDescription>
                        {t("form.randomCountHint", { available: bank.questions.length })}
                      </FieldDescription>
                      <FieldError>{message(errors.randomCount?.message)}</FieldError>
                    </Field>
                    <Field data-invalid={Boolean(errors.randomCases)}>
                      <FieldLabel htmlFor="exam-random-cases">{t("form.randomCasesLabel")}</FieldLabel>
                      <Input
                        id="exam-random-cases"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        className="h-11 text-base"
                        {...numberField("randomCases")}
                      />
                      <FieldDescription>{t("form.randomCasesHint", { available: bank.cases.length })}</FieldDescription>
                      <FieldError>{message(errors.randomCases?.message)}</FieldError>
                    </Field>
                  </div>
                ) : (
                  <QuestionPicker
                    bank={bank}
                    questionIds={questionIds}
                    caseIds={caseIds}
                    onChange={(next) => {
                      form.setValue("questionIds", next.questionIds, { shouldValidate: form.formState.isSubmitted });
                      form.setValue("caseIds", next.caseIds, { shouldValidate: form.formState.isSubmitted });
                    }}
                  />
                )}
              </>
            )}
            <FieldError>{message(errors.questionIds?.message)}</FieldError>
          </FieldSet>
        ) : null}
      </FieldGroup>

      {serverError ? (
        <Alert variant="destructive">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="h-11 px-5" disabled={isSubmitting}>
          {isSubmitting ? t("form.saving") : exam ? t("form.save") : t("form.create")}
        </Button>
        <Button asChild variant="outline" className="h-11 px-5">
          <Link href={exam ? `/mock-exams/${exam.id}` : "/mock-exams"}>{tc("cancel")}</Link>
        </Button>
      </div>
    </form>
  );
}
