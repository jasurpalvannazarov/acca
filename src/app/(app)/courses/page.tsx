import { getLocale, getTranslations } from "next-intl/server";
import { CourseFormDialog } from "@/features/courses/components/CourseFormDialog";
import { CourseList } from "@/features/courses/components/CourseList";
import { listCourses } from "@/features/courses/service";
import { requirePageUser } from "@/lib/auth";

export default async function CoursesPage(): Promise<React.JSX.Element> {
  const user = await requirePageUser();
  const canEdit = user.role === "admin";
  const [t, courses] = await Promise.all([getTranslations("courses"), listCourses(user.id, await getLocale())]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        {courses.length > 0 && canEdit ? <CourseFormDialog /> : null}
      </div>
      <CourseList courses={courses} canEdit={canEdit} />
    </div>
  );
}
