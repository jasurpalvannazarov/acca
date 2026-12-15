import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Progress } from "@/components/ui/progress";
import { CourseFormDialog } from "@/features/courses/components/CourseFormDialog";
import { DeleteCourseButton } from "@/features/courses/components/DeleteCourseButton";
import type { CourseSummary } from "@/features/courses/schema";
import { Original, Translation } from "@/components/Translation";

/** `canEdit`: the admin sees create, edit and delete; a student only studies (FEAT-14). */
export async function CourseList({
  courses,
  canEdit,
}: {
  courses: CourseSummary[];
  canEdit: boolean;
}): Promise<React.JSX.Element> {
  const t = await getTranslations("courses");

  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-8">
        <p className="max-w-prose text-muted-foreground">{canEdit ? t("empty") : t("emptyStudent")}</p>
        {canEdit ? <CourseFormDialog /> : null}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
      {courses.map((course) => (
        <li key={course.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 md:px-6">
          <div className="min-w-0 flex-1 basis-64">
            <Link href={`/courses/${course.id}`} className="font-semibold hover:underline">
              <Original text={course.title} translated={course.titleTr} />
            </Link>
            <Translation text={course.titleTr} />
            {course.description ? <p className="text-sm text-muted-foreground">{course.description}</p> : null}
          </div>
          <div className="flex w-56 flex-col gap-1.5">
            <span className="text-sm text-muted-foreground">
              {course.moduleCount === 0
                ? t("moduleCount", { count: 0 })
                : t("completion", {
                    completed: course.completedCount,
                    total: course.moduleCount,
                    percent: course.completionPercent,
                  })}
            </span>
            {course.moduleCount > 0 ? (
              <Progress value={course.completionPercent} aria-label={`${course.completionPercent}%`} />
            ) : null}
          </div>
          {canEdit ? (
            <div className="flex gap-2">
              <CourseFormDialog course={course} />
              <DeleteCourseButton course={course} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
