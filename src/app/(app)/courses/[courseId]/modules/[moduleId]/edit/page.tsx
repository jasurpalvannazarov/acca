import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ModuleForm } from "@/features/courses/components/ModuleForm";
import { getModule, NotFoundError } from "@/features/courses/service";
import { requirePageAdmin } from "@/lib/auth";

type Params = Promise<{ courseId: string; moduleId: string }>;

export default async function EditModulePage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { courseId, moduleId } = await params;
  const user = await requirePageAdmin();
  const t = await getTranslations("courses");
  const courseModule = await getModule(user.id, courseId, moduleId).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const base = `/courses/${courseModule.courseId}`;
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[
          { label: t("title"), href: "/courses" },
          { label: courseModule.courseTitle, href: base },
          { label: courseModule.title, href: `${base}/modules/${courseModule.id}` },
          { label: t("editModule") },
        ]}
      />
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("editModule")}</h1>
      <ModuleForm
        courseId={courseModule.courseId}
        courseModule={{ id: courseModule.id, title: courseModule.title, notes: courseModule.notes }}
      />
    </div>
  );
}
