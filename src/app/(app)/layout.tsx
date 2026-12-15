import { AppHeader } from "@/components/layout/AppHeader";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { requirePageUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }): Promise<React.JSX.Element> {
  const user = await requirePageUser();
  return (
    <SidebarProvider>
      <AppSidebar user={{ name: user.name, email: user.email, isAdmin: user.role === "admin" }} />
      <SidebarInset>
        <AppHeader />
        <main className="w-full max-w-6xl px-4 py-8 md:px-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
