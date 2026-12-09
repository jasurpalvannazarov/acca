import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";

/** A new account has no courses yet: one sentence and the one primary action (ui.md §7 empty state). */
export async function EmptyDashboard(): Promise<React.JSX.Element> {
  const t = await getTranslations("dashboard");
  return (
    <section className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-5 md:p-6">
      <h2 className="font-heading text-xl font-semibold">{t("emptyTitle")}</h2>
      <p className="max-w-prose text-muted-foreground">{t("emptyText")}</p>
      <Button asChild className="h-11 px-5">
        <Link href="/courses">{t("emptyAction")}</Link>
      </Button>
    </section>
  );
}
