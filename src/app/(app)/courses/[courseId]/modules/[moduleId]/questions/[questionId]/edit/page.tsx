import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getModule, NotFoundError } from "@/features/courses/service";
import * as practice from "@/features/practice/service";
import { requirePageAdmin } from "@/lib/auth";
import { ModuleCrumbs } from "@/features/practice/components/ModuleCrumbs";
import { QuestionForm } from "@/features/practice/components/QuestionForm";

type Params = Promise<{ courseId: string; moduleId: string; questionId: string }>;

export default async function EditQuestionPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { courseId, moduleId, questionId } = await params;
  const user = await requirePageAdmin();
  const t = await getTranslations("practice");
  const courseModule = await getModule(user.id, courseId, moduleId).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const crumbs = { courseId, courseTitle: courseModule.courseTitle, moduleId, moduleTitle: courseModule.title };
  const questionsHref = `/courses/${courseId}/modules/${moduleId}/questions`;
  const values = await practice.getQuestionForEdit(user.id, questionId).catch((error: unknown) => {
    if (error instanceof practice.NotFoundError) notFound();
    throw error;
  });
  return (
    <div className="flex flex-col gap-6">
      <ModuleCrumbs
        {...crumbs}
        extra={[{ label: t("questions"), href: questionsHref }, { label: t("editQuestion") }]}
      />
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("editQuestion")}</h1>
      {values ? (
        <QuestionForm moduleId={moduleId} backHref={questionsHref} question={{ id: questionId, values }} />
      ) : (
        <p className="text-muted-foreground">{t("notEditable")}</p>
      )}
    </div>
  );
}
