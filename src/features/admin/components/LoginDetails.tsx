"use client";

// Client component: copies the login to the clipboard.
import { CopyIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** The email and password to hand to the student, shown once right after they are set. */
export function LoginDetails({ email, password }: { email: string; password: string }): React.JSX.Element {
  const t = useTranslations("admin");

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(`${email}\n${password}`);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground">{t("giveLogin")}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-border p-4">
        <dt className="text-muted-foreground">{t("email")}</dt>
        <dd className="break-all font-medium">{email}</dd>
        <dt className="text-muted-foreground">{t("password")}</dt>
        <dd className="break-all font-mono font-medium">{password}</dd>
      </dl>
      <p className="text-sm text-muted-foreground">{t("shownOnce")}</p>
      <Button type="button" variant="outline" className="h-11 self-start px-4" onClick={() => void copy()}>
        <CopyIcon aria-hidden="true" />
        {t("copy")}
      </Button>
    </div>
  );
}
