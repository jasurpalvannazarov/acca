import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getModule, NotFoundError } from "@/features/courses/service";
import { isLocale } from "@/i18n/locales";
import { requirePageUser } from "@/lib/auth";
import { ModuleCrumbs } from "@/features/practice/components/ModuleCrumbs";
import { PracticeSession } from "@/features/practice/components/PracticeSession";
import { getPracticeQuestions } from "@/features/practice/service";
import { Original, Translation } from "@/components/Translation";

type Params = Promise<{ courseId: string; moduleId: string }>;

export default async function PracticePage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { courseId, moduleId } = await params;
  const user = await requirePageUser();
  const locale = await getLocale();
  const t = await getTranslations("practice");
  const courseModule = await getModule(user.id, courseId, moduleId, isLocale(locale) ? locale : undefined).catch(
    (error: unknown) => {
      if (error instanceof NotFoundError) notFound();
      throw error;
    },
  );
  const crumbs = { courseId, courseTitle: courseModule.courseTitle, moduleId, moduleTitle: courseModule.title };
  const questions = await getPracticeQuestions(user.id, moduleId, locale);
  return (
    <div className="flex flex-col gap-6">
      <ModuleCrumbs {...crumbs} extra={[{ label: t("title") }]} />
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        {t("title")}: <Original text={courseModule.title} translated={courseModule.titleTr} />
        <Translation text={courseModule.titleTr} className="text-base" />
      </h1>
      <PracticeSession questions={questions} backHref={`/courses/${courseId}/modules/${moduleId}`} />
    </div>
  );
}
