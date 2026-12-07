"use client";

// Error boundaries must be client components.
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }): React.JSX.Element {
  const t = useTranslations("errors");
  return (
    <div role="alert" className="flex flex-col items-start gap-4 p-8">
      <p>{t("generic")}</p>
      <Button type="button" onClick={reset}>
        {t("retry")}
      </Button>
    </div>
  );
}
