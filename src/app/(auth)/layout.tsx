import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { getCurrentUser } from "@/lib/auth";

export default async function AuthLayout({ children }: { children: React.ReactNode }): Promise<React.JSX.Element> {
  if (await getCurrentUser()) redirect("/dashboard");
  const t = await getTranslations();
  return (
    <div className="flex min-h-screen flex-wrap">
      <aside className="flex flex-[1_1_26rem] flex-col justify-between gap-10 bg-sidebar px-6 py-10 text-sidebar-foreground md:px-16">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-sidebar-primary font-bold text-sidebar-primary-foreground">
            a
          </span>
          <span className="text-xl font-bold text-sidebar-accent-foreground">{t("app.name")}</span>
        </div>
        <div className="max-w-md">
          <h2 className="font-heading text-3xl font-semibold leading-tight tracking-tight text-sidebar-accent-foreground md:text-4xl">
            {t("authShell.title")}
          </h2>
          <p className="mt-3 text-base leading-relaxed">{t("authShell.text")}</p>
        </div>
        <span className="text-sm text-sidebar-muted-foreground">{t("app.tagline")}</span>
      </aside>
      <main className="flex flex-[1_1_30rem] flex-col px-5 pb-10 pt-6 md:px-12">
        <div className="flex justify-end">
          <LanguageSwitch />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">{children}</div>
      </main>
    </div>
  );
}
