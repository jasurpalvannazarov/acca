import { getTranslations } from "next-intl/server";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { HeaderTitle } from "@/components/layout/HeaderTitle";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { SignOutButton } from "@/components/layout/SignOutButton";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export async function AppHeader(): Promise<React.JSX.Element> {
  const t = await getTranslations("nav");
  return (
    <header className="flex min-h-16 flex-wrap items-center gap-3 border-b border-border bg-card px-4 py-2 md:px-8">
      <SidebarTrigger className="size-11 md:hidden" aria-label={t("openMenu")} />
      <HeaderTitle />
      <LanguageSwitch />
      <ThemeToggle />
      <SignOutButton />
    </header>
  );
}
