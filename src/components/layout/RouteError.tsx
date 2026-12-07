"use client";

// Error boundaries are client components.
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function RouteError({ reset }: { reset: () => void }): React.JSX.Element {
  const t = useTranslations("errors");
  return (
    <div role="alert" className="flex flex-col items-start gap-4 p-8">
      <p>{t("generic")}</p>
      <Button type="button" className="h-11" onClick={reset}>
        {t("retry")}
      </Button>
    </div>
  );
}
