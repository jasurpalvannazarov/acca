"use client";

// Client component: highlights the active route and uses the sidebar's open/close state.
import { BookOpenIcon, ClipboardCheckIcon, FileStackIcon, HouseIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const NAV = [
  { href: "/dashboard", key: "dashboard", icon: HouseIcon },
  { href: "/courses", key: "courses", icon: BookOpenIcon },
  { href: "/mock-exams", key: "mockExams", icon: ClipboardCheckIcon },
] as const;

/** FEAT-14: only the admin sees the students section (while it is on, `@/lib/sections`); FEAT-15: and their own new FA mocks. */
const ADMIN_NAV = [
  { href: "/fa-mocks", key: "faMocks", icon: FileStackIcon },
  { href: "/admin/users", key: "students", icon: UsersIcon },
] as const;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

export function AppSidebar({
  user,
  showStudents,
}: {
  user: { name: string; email: string; isAdmin: boolean };
  showStudents: boolean;
}): React.JSX.Element {
  const t = useTranslations("nav");
  const tApp = useTranslations("app");
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader className="px-4 py-5">
        <Link href="/dashboard" className="text-sidebar-foreground" aria-label={tApp("name")}>
          <BrandMark name={tApp("name")} />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu aria-label={t("label")}>
              {[
                ...NAV,
                ...(user.isAdmin ? ADMIN_NAV.filter((item) => showStudents || item.key !== "students") : []),
              ].map(({ href, key, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild isActive={active} size="lg">
                      <Link href={href} aria-current={active ? "page" : undefined}>
                        <Icon aria-hidden="true" />
                        <span>{t(key)}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3 px-1 py-1">
          <Avatar className="size-10">
            <AvatarFallback className="bg-sidebar-foreground font-semibold text-sidebar">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-sidebar-accent-foreground">{user.name}</span>
            <span className="truncate text-sm text-sidebar-muted-foreground">{user.email}</span>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
