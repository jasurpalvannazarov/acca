"use client";

// Client component: calls the locale action and refreshes the page in the new language.
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setLocaleAction } from "@/features/auth/actions";
import { locales, type Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

export function LanguageSwitch({ className }: { className?: string }): React.JSX.Element {
  const t = useTranslations("language");
  const te = useTranslations("errors");
  const current = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function choose(locale: Locale): void {
    if (locale === current) return;
    startTransition(async () => {
      const result = await setLocaleAction(locale);
      if (!result.success) {
        toast.error(te("generic"));
        return;
      }
      router.refresh();
    });
  }

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn("inline-flex gap-0.5 rounded-md bg-muted p-0.5", className)}
    >
      {locales.map((locale) => (
        <Button
          key={locale}
          type="button"
          size="sm"
          variant={locale === current ? "outline" : "ghost"}
          className="h-11 min-w-11 px-2 text-xs font-semibold uppercase"
          aria-pressed={locale === current}
          aria-label={t(locale)}
          lang={locale}
          disabled={isPending}
          onClick={() => choose(locale)}
        >
          {locale}
        </Button>
      ))}
    </div>
  );
}
