import { getTranslations } from "next-intl/server";

// Placeholder until FEAT-05 builds the dashboard.
export default async function DashboardPage(): Promise<React.JSX.Element> {
  const t = await getTranslations("dashboard");
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="max-w-prose text-muted-foreground">{t("placeholder")}</p>
    </div>
  );
}
