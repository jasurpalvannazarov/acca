"use client";

// Client component: the "generate" button fills the field with a random password in the browser.
import { RefreshCwIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { generatePassword, PASSWORD_MIN } from "@/features/admin/schema";

type Props = {
  id: string;
  registration: UseFormRegisterReturn<"password">;
  error?: string;
  onGenerate: (password: string) => void;
};

function randomIndex(max: number): number {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return (value[0] ?? 0) % max;
}

/** The password the admin gives to the student: shown in plain text, so it can be read out or copied. */
export function PasswordField({ id, registration, error, onGenerate }: Props): React.JSX.Element {
  const t = useTranslations("admin");
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{t("password")}</FieldLabel>
      <div className="flex gap-2">
        <Input
          id={id}
          type="text"
          autoComplete="off"
          spellCheck={false}
          className="h-11 font-mono text-base"
          aria-invalid={Boolean(error)}
          {...registration}
        />
        <Button
          type="button"
          variant="outline"
          className="h-11 shrink-0 px-4"
          onClick={() => onGenerate(generatePassword(randomIndex))}
        >
          <RefreshCwIcon aria-hidden="true" />
          {t("generate")}
        </Button>
      </div>
      {error ? (
        <FieldError>{t(`validation.${error}`, { min: PASSWORD_MIN })}</FieldError>
      ) : (
        <FieldDescription>{t("passwordHint", { min: PASSWORD_MIN })}</FieldDescription>
      )}
    </Field>
  );
}
