"use client";

// Client component: form state, submit handler and the Better Auth browser client.
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authErrorKey, signInSchema, type AuthErrorKey, type SignInValues } from "@/features/auth/schema";
import { authClient } from "@/lib/auth-client";
import { loginToEmail } from "@/lib/login";

export function SignInForm(): React.JSX.Element {
  const t = useTranslations("signIn");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const router = useRouter();
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: SignInValues): Promise<void> {
    setServerError(null);
    const { error } = await authClient.signIn.email({ ...values, email: loginToEmail(values.email) });
    if (error) {
      setServerError(authErrorKey(error));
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
        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input
            className="h-11 text-base"
            id="email"
            type="text"
            autoCapitalize="none"
            spellCheck={false}
            autoComplete="username"
            aria-invalid={Boolean(errors.email)}
            {...form.register("email")}
          />
          <FieldError>{errors.email?.message ? tv(errors.email.message) : null}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.password)}>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <Input
            className="h-11 text-base"
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            {...form.register("password")}
          />
          <FieldError>{errors.password?.message ? tv(errors.password.message) : null}</FieldError>
        </Field>
      </FieldGroup>
      {serverError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{te(serverError)}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" size="lg" className="h-11 text-base" disabled={isSubmitting}>
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t("noAccount")}{" "}
        <Link href="/sign-up" className="font-medium text-primary underline-offset-4 hover:underline">
          {t("createAccount")}
        </Link>
      </p>
    </form>
  );
}
