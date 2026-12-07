import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";

export default async function NotFound(): Promise<React.JSX.Element> {
  const t = await getTranslations("notFound");
  return (
    <div className="flex flex-col items-start gap-4 p-8">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground">{t("text")}</p>
      <Button asChild className="h-11 px-5">
        <Link href="/dashboard">{t("back")}</Link>
      </Button>
    </div>
  );
}
