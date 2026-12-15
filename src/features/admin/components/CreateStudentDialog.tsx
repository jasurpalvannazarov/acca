"use client";

// Client component: dialog state, form state and the create action; then shows the login once.
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlusIcon } from "lucide-react";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createStudentAction } from "@/features/admin/actions";
import { LoginDetails } from "@/features/admin/components/LoginDetails";
import { PasswordField } from "@/features/admin/components/PasswordField";
import { studentInputSchema, type StudentInput, type StudentValues } from "@/features/admin/schema";

const EMPTY: StudentInput = { name: "", email: "", password: "" };

export function CreateStudentDialog(): React.JSX.Element {
  const t = useTranslations("admin");
  const tc = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const form = useForm<StudentInput, unknown, StudentValues>({
    resolver: zodResolver(studentInputSchema),
    defaultValues: EMPTY,
  });
  const { errors, isSubmitting } = form.formState;

  function onOpenChange(next: boolean): void {
    setOpen(next);
    if (!next) {
      // Refresh the list only now: refreshing earlier re-renders the page (the first student replaces the empty
      // state) and would close the dialog before the login is read.
      if (created) router.refresh();
      // The password is never kept after the dialog closes.
      form.reset(EMPTY);
      setCreated(null);
      setServerError(null);
    }
  }

  async function onSubmit(values: StudentValues): Promise<void> {
    setServerError(null);
    const result = await createStudentAction(values);
    if (!result.success) {
      setServerError(t(`errors.${result.error ?? "generic"}`));
      return;
    }
    toast.success(t("created"));
    setCreated({ email: values.email, password: values.password });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" className="h-11 px-4">
          <UserPlusIcon aria-hidden="true" />
          {t("newStudent")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{created ? t("createdTitle") : t("newStudent")}</DialogTitle>
        </DialogHeader>
        {created ? (
          <>
            <LoginDetails email={created.email} password={created.password} />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" className="h-11">
                  {t("done")}
                </Button>
              </DialogClose>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
            <FieldGroup>
              <Field data-invalid={Boolean(errors.name)}>
                <FieldLabel htmlFor="student-name">{t("name")}</FieldLabel>
                <Input
                  id="student-name"
                  autoComplete="off"
                  className="h-11 text-base"
                  aria-invalid={Boolean(errors.name)}
                  {...form.register("name")}
                />
                <FieldError>{errors.name?.message ? t(`validation.${errors.name.message}`) : null}</FieldError>
              </Field>
              <Field data-invalid={Boolean(errors.email)}>
                <FieldLabel htmlFor="student-email">{t("email")}</FieldLabel>
                <Input
                  id="student-email"
                  type="email"
                  autoComplete="off"
                  className="h-11 text-base"
                  aria-invalid={Boolean(errors.email)}
                  {...form.register("email")}
                />
                <FieldError>{errors.email?.message ? t(`validation.${errors.email.message}`) : null}</FieldError>
              </Field>
              <PasswordField
                id="student-password"
                registration={form.register("password")}
                error={errors.password?.message}
                onGenerate={(password) => form.setValue("password", password, { shouldValidate: true })}
              />
            </FieldGroup>
            {serverError ? (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{serverError}</AlertDescription>
              </Alert>
            ) : null}
            <DialogFooter>
              <Button type="submit" className="h-11" disabled={isSubmitting}>
                {isSubmitting ? t("creating") : t("create")}
              </Button>
              <DialogClose asChild>
                <Button type="button" variant="outline" className="h-11">
                  {tc("cancel")}
                </Button>
              </DialogClose>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
