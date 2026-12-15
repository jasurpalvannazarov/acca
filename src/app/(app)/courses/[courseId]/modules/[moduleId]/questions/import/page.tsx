import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getModule, NotFoundError } from "@/features/courses/service";
import { requirePageAdmin } from "@/lib/auth";
import { ImportForm } from "@/features/practice/components/ImportForm";
import { ModuleCrumbs } from "@/features/practice/components/ModuleCrumbs";

type Params = Promise<{ courseId: string; moduleId: string }>;

export default async function ImportQuestionsPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { courseId, moduleId } = await params;
  const user = await requirePageAdmin();
  const t = await getTranslations("practice");
  const courseModule = await getModule(user.id, courseId, moduleId).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const crumbs = { courseId, courseTitle: courseModule.courseTitle, moduleId, moduleTitle: courseModule.title };
  const questionsHref = `/courses/${courseId}/modules/${moduleId}/questions`;
  return (
    <div className="flex flex-col gap-6">
      <ModuleCrumbs {...crumbs} extra={[{ label: t("questions"), href: questionsHref }, { label: t("importTitle") }]} />
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("importTitle")}</h1>
      <ImportForm moduleId={moduleId} backHref={questionsHref} />
    </div>
  );
}
