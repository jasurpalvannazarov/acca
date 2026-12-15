import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ModuleForm } from "@/features/courses/components/ModuleForm";
import { getCourse, NotFoundError } from "@/features/courses/service";
import { requirePageAdmin } from "@/lib/auth";

export default async function NewModulePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}): Promise<React.JSX.Element> {
  const { courseId } = await params;
  const user = await requirePageAdmin();
  const t = await getTranslations("courses");
  const course = await getCourse(user.id, courseId).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[
          { label: t("title"), href: "/courses" },
          { label: course.title, href: `/courses/${course.id}` },
          { label: t("newModule") },
        ]}
      />
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("newModule")}</h1>
      <ModuleForm courseId={course.id} />
    </div>
  );
}
