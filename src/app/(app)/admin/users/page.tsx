import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CreateStudentDialog } from "@/features/admin/components/CreateStudentDialog";
import { StudentList } from "@/features/admin/components/StudentList";
import { listStudents } from "@/features/admin/service";
import { requirePageAdmin } from "@/lib/auth";
import { studentsSectionOn } from "@/lib/sections";

export default async function StudentsPage(): Promise<React.JSX.Element> {
  if (!studentsSectionOn()) notFound();
  await requirePageAdmin();
  const [t, students] = await Promise.all([getTranslations("admin"), listStudents()]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        {/* Always here, never inside the empty state: creating the first student re-renders the list, and a dialog
            inside it would close before the new login is read. */}
        <CreateStudentDialog />
      </div>
      <StudentList students={students} />
    </div>
  );
}
