"use client";

// Client component: dialog state, form state and the reset action; then shows the new login once.
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRoundIcon } from "lucide-react";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { resetStudentPasswordAction } from "@/features/admin/actions";
import { LoginDetails } from "@/features/admin/components/LoginDetails";
import { PasswordField } from "@/features/admin/components/PasswordField";
import { passwordInputSchema, type PasswordInput } from "@/features/admin/schema";

type Props = { student: { id: string; name: string; login: string } };

export function ResetPasswordDialog({ student }: Props): React.JSX.Element {
  const t = useTranslations("admin");
  const tc = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const form = useForm<PasswordInput>({ resolver: zodResolver(passwordInputSchema), defaultValues: { password: "" } });
  const { errors, isSubmitting } = form.formState;

  function onOpenChange(next: boolean): void {
    setOpen(next);
    if (!next) {
      form.reset({ password: "" });
      setNewPassword(null);
      setServerError(null);
    }
  }

  async function onSubmit(values: PasswordInput): Promise<void> {
    setServerError(null);
    const result = await resetStudentPasswordAction(student.id, values);
    if (!result.success) {
      setServerError(t(`errors.${result.error ?? "generic"}`));
      return;
    }
    toast.success(t("passwordReset"));
    setNewPassword(values.password);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11"
          aria-label={t("resetFor", { name: student.name || student.login })}
        >
          <KeyRoundIcon aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("resetTitle", { name: student.name || student.login })}</DialogTitle>
          {newPassword ? null : <DialogDescription>{t("resetText")}</DialogDescription>}
        </DialogHeader>
        {newPassword ? (
          <>
            <LoginDetails login={student.login} password={newPassword} />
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
            <PasswordField
              id={`reset-password-${student.id}`}
              registration={form.register("password")}
              error={errors.password?.message}
              onGenerate={(password) => form.setValue("password", password, { shouldValidate: true })}
            />
            {serverError ? (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{serverError}</AlertDescription>
              </Alert>
            ) : null}
            <DialogFooter>
              <Button type="submit" className="h-11" disabled={isSubmitting}>
                {isSubmitting ? t("saving") : t("setPassword")}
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
