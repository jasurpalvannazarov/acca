import { AppHeader } from "@/components/layout/AppHeader";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { displayLogin } from "@/lib/login";
import { studentsSectionOn } from "@/lib/sections";

export default async function AppLayout({ children }: { children: React.ReactNode }): Promise<React.JSX.Element> {
  const user = await requirePageUser();
  // FEAT-14: a student created by the admin has no name yet and must give it before anything else.
  if (!user.name.trim()) redirect("/welcome");
  return (
    <SidebarProvider>
      <AppSidebar
        user={{ name: user.name, email: displayLogin(user.email), isAdmin: user.role === "admin" }}
        showStudents={studentsSectionOn()}
      />
      <SidebarInset>
        <AppHeader />
        <main className="w-full max-w-6xl px-4 py-8 md:px-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
