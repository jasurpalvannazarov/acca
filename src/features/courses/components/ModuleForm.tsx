"use client";

// Client component: form state and the create/update module actions.
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createModuleAction, updateModuleAction } from "@/features/courses/actions";
import { moduleInputSchema, type ModuleInput } from "@/features/courses/schema";

type Props = { courseId: string; courseModule?: { id: string; title: string; notes: string } };

export function ModuleForm({ courseId, courseModule }: Props): React.JSX.Element {
  const t = useTranslations("courses");
  const tc = useTranslations("common");
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<ModuleInput>({
    resolver: zodResolver(moduleInputSchema),
    defaultValues: { title: courseModule?.title ?? "", notes: courseModule?.notes ?? "" },
  });
  const { errors, isSubmitting } = form.formState;
  const backHref = courseModule ? `/courses/${courseId}/modules/${courseModule.id}` : `/courses/${courseId}`;

  async function onSubmit(values: ModuleInput): Promise<void> {
    setServerError(null);
    const result = courseModule
      ? await updateModuleAction(courseModule.id, values)
      : await createModuleAction(courseId, values);
    if (!result.success) {
      setServerError(t(`errors.${result.error ?? "generic"}`));
      return;
    }
    toast.success(courseModule ? t("saved") : t("created"));
    const id = courseModule ? courseModule.id : result.data && "id" in result.data ? result.data.id : null;
    router.push(id ? `/courses/${courseId}/modules/${id}` : `/courses/${courseId}`);
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex max-w-3xl flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={Boolean(errors.title)}>
          <FieldLabel htmlFor="module-title">{t("titleLabel")}</FieldLabel>
          <Input
            id="module-title"
            className="h-11 text-base"
            placeholder={t("moduleTitlePlaceholder")}
            aria-invalid={Boolean(errors.title)}
            {...form.register("title")}
          />
          <FieldError>{errors.title?.message ? t(`validation.${errors.title.message}`) : null}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.notes)}>
          <FieldLabel htmlFor="module-notes">{t("notesLabel")}</FieldLabel>
          <Textarea
            id="module-notes"
            rows={18}
            className="font-mono text-base"
            aria-invalid={Boolean(errors.notes)}
            {...form.register("notes")}
          />
          {errors.notes?.message ? (
            <FieldError>{t(`validation.${errors.notes.message}`)}</FieldError>
          ) : (
            <FieldDescription>{t("notesHint")}</FieldDescription>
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
          {isSubmitting ? t("saving") : courseModule ? t("save") : t("createModule")}
        </Button>
        <Button asChild variant="outline" className="h-11 px-5">
          <Link href={backHref}>{tc("cancel")}</Link>
        </Button>
      </div>
    </form>
  );
}
