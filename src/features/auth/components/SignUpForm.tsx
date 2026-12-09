"use client";

// Client component: form state, submit handler and the Better Auth browser client.
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authErrorKey, signUpSchema, type AuthErrorKey, type SignUpValues } from "@/features/auth/schema";
import { authClient } from "@/lib/auth-client";

type FieldName = keyof SignUpValues;

const FIELDS: ReadonlyArray<{ name: FieldName; type: string; autoComplete: string }> = [
  { name: "name", type: "text", autoComplete: "name" },
  { name: "email", type: "email", autoComplete: "email" },
  { name: "password", type: "password", autoComplete: "new-password" },
  { name: "confirmPassword", type: "password", autoComplete: "new-password" },
];

export function SignUpForm(): React.JSX.Element {
  const t = useTranslations("signUp");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const router = useRouter();
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });
  const errors: FieldErrors<SignUpValues> = form.formState.errors;
  const { isSubmitting } = form.formState;

  async function onSubmit(values: SignUpValues): Promise<void> {
    setServerError(null);
    const { error } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    });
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
        {FIELDS.map(({ name, type, autoComplete }) => {
          const message = errors[name]?.message;
          return (
            <Field key={name} data-invalid={Boolean(message)}>
              <FieldLabel htmlFor={name}>{t(name)}</FieldLabel>
              <Input
                className="h-11 text-base"
                id={name}
                type={type}
                autoComplete={autoComplete}
                aria-invalid={Boolean(message)}
                {...form.register(name)}
              />
              {name === "password" && !message ? <FieldDescription>{t("passwordHint")}</FieldDescription> : null}
              <FieldError>{message ? tv(message) : null}</FieldError>
            </Field>
          );
        })}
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
        {t("haveAccount")}{" "}
        <Link href="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </form>
  );
}
