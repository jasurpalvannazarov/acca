"use client";

// Client component: dialog state, form state and the create/update actions.
import { zodResolver } from "@hookform/resolvers/zod";
import { PencilIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createCourseAction, updateCourseAction } from "@/features/courses/actions";
import { courseInputSchema, type CourseInput, type CourseValues } from "@/features/courses/schema";

type Props = { course?: { id: string; title: string; description: string | null } };

export function CourseFormDialog({ course }: Props): React.JSX.Element {
  const t = useTranslations("courses");
  const tc = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<CourseInput, unknown, CourseValues>({
    resolver: zodResolver(courseInputSchema),
    defaultValues: { title: course?.title ?? "", description: course?.description ?? "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: CourseValues): Promise<void> {
    setServerError(null);
    const result = course ? await updateCourseAction(course.id, values) : await createCourseAction(values);
    if (!result.success) {
      setServerError(t(`errors.${result.error ?? "generic"}`));
      return;
    }
    toast.success(course ? t("saved") : t("created"));
    setOpen(false);
    if (!course) form.reset();
    if (!course && result.data && "id" in result.data) router.push(`/courses/${result.data.id}`);
    else router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {course ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11"
            aria-label={t("editItem", { title: course.title })}
          >
            <PencilIcon aria-hidden="true" />
          </Button>
        ) : (
          <Button type="button" className="h-11 px-4">
            <PlusIcon aria-hidden="true" />
            {t("newCourse")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>{course ? t("editCourse") : t("newCourse")}</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field data-invalid={Boolean(errors.title)}>
              <FieldLabel htmlFor="course-title">{t("titleLabel")}</FieldLabel>
              <Input
                id="course-title"
                className="h-11 text-base"
                aria-invalid={Boolean(errors.title)}
                {...form.register("title")}
              />
              <FieldError>{errors.title?.message ? t(`validation.${errors.title.message}`) : null}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors.description)}>
              <FieldLabel htmlFor="course-description">{t("descriptionLabel")}</FieldLabel>
              <Textarea
                id="course-description"
                rows={3}
                className="text-base"
                aria-invalid={Boolean(errors.description)}
                {...form.register("description")}
              />
              {errors.description?.message ? (
                <FieldError>{t(`validation.${errors.description.message}`)}</FieldError>
              ) : (
                <FieldDescription>{t("descriptionHint")}</FieldDescription>
              )}
            </Field>
          </FieldGroup>
          {serverError ? (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}
          <DialogFooter>
            <Button type="submit" className="h-11" disabled={isSubmitting}>
              {isSubmitting ? t("saving") : course ? t("save") : t("create")}
            </Button>
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-11">
                {tc("cancel")}
              </Button>
            </DialogClose>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
