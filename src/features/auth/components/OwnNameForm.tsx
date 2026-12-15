"use client";

// Client component: form state and the save-name action.
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { setOwnNameAction } from "@/features/auth/actions";
import { ownNameSchema, type OwnNameValues } from "@/features/auth/schema";

/** FEAT-14: a new student gives their name before using the app (the admin creates the account with a login only). */
export function OwnNameForm(): React.JSX.Element {
  const t = useTranslations("welcome");
  const tv = useTranslations("validation");
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const form = useForm<OwnNameValues>({ resolver: zodResolver(ownNameSchema), defaultValues: { name: "" } });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: OwnNameValues): Promise<void> {
    setFailed(false);
    const result = await setOwnNameAction(values);
    if (!result.success) {
      setFailed(true);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>
      <FieldGroup>
        <Field data-invalid={Boolean(errors.name)}>
          <FieldLabel htmlFor="own-name">{t("name")}</FieldLabel>
          <Input
            className="h-11 text-base"
            id="own-name"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            {...form.register("name")}
          />
          {errors.name?.message ? (
            <FieldError>{tv(errors.name.message)}</FieldError>
          ) : (
            <FieldDescription>{t("hint")}</FieldDescription>
          )}
        </Field>
      </FieldGroup>
      {failed ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{t("failed")}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" size="lg" className="h-11 text-base" disabled={isSubmitting}>
        {isSubmitting ? t("saving") : t("continue")}
      </Button>
    </form>
  );
}
