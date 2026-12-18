"use client";

// Client component: the header lives in the shared layout, so it reads the current route to name the page.
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

const TITLES = [
  { prefix: "/dashboard", key: "dashboard" },
  { prefix: "/courses", key: "courses" },
  { prefix: "/mock-exams", key: "mockExams" },
  { prefix: "/admin/users", key: "students" },
  { prefix: "/fa-mocks", key: "faMocks" },
] as const;

export function HeaderTitle(): React.JSX.Element {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const match = TITLES.find(({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return <span className="min-w-0 flex-1 truncate font-semibold">{match ? t(match.key) : null}</span>;
}
