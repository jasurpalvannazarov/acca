import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CourseFormDialog } from "@/features/courses/components/CourseFormDialog";
import { DeleteCourseButton } from "@/features/courses/components/DeleteCourseButton";
import { LearningPathList } from "@/features/courses/components/LearningPathList";
import { ModuleList } from "@/features/courses/components/ModuleList";
import { getCourse, getLearningPath, NotFoundError } from "@/features/courses/service";
import type { CourseDetail } from "@/features/courses/schema";
import { requirePageUser } from "@/lib/auth";
import { Original, Translation } from "@/components/Translation";

async function loadCourse(userId: string, courseId: string): Promise<CourseDetail> {
  try {
    return await getCourse(userId, courseId, await getLocale());
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}): Promise<React.JSX.Element> {
  const { courseId } = await params;
  const user = await requirePageUser();
  const canEdit = user.role === "admin";
  const [t, course] = await Promise.all([getTranslations("courses"), loadCourse(user.id, courseId)]);
  const path = await getLearningPath(user.id, courseId, await getLocale());
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs label={t("breadcrumb")} items={[{ label: t("title"), href: "/courses" }, { label: course.title }]} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-80">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            <Original text={course.title} translated={course.titleTr} />
            <Translation text={course.titleTr} className="text-base" />
          </h1>
          {course.description ? <p className="max-w-prose text-muted-foreground">{course.description}</p> : null}
        </div>
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            {course.moduleCount > 0 ? (
              <Button asChild className="h-11 px-4">
                <Link href={`/courses/${course.id}/modules/new`}>
                  <PlusIcon aria-hidden="true" />
                  {t("newModule")}
                </Link>
              </Button>
            ) : null}
            <CourseFormDialog course={course} />
            <DeleteCourseButton course={course} redirectTo="/courses" />
          </div>
        ) : null}
      </div>
      {course.moduleCount > 0 ? (
        <div className="flex max-w-md flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">
            {t("completion", {
              completed: course.completedCount,
              total: course.moduleCount,
              percent: course.completionPercent,
            })}
          </span>
          <Progress value={course.completionPercent} aria-label={`${course.completionPercent}%`} />
        </div>
      ) : null}
      <section className="flex flex-col gap-3" aria-labelledby="modules-heading">
        <h2 id="modules-heading" className="font-heading text-xl font-semibold">
          {course.modules.length > 0 ? t("path.pathHeading") : t("modules")}
        </h2>
        {/* No modules yet: the empty state, plus any mocks the course already has (BUG-09-b). */}
        {course.modules.length === 0 ? (
          <ModuleList courseId={course.id} modules={course.modules} canEdit={canEdit} />
        ) : null}
        {course.modules.length > 0 || path.mocks.length > 0 ? (
          <LearningPathList courseId={course.id} path={path} />
        ) : null}
      </section>
    </div>
  );
}
