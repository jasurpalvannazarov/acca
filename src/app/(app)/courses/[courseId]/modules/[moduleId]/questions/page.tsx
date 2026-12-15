import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getModule, NotFoundError } from "@/features/courses/service";
import { requirePageAdmin } from "@/lib/auth";
import { PlusIcon, UploadIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ModuleCrumbs } from "@/features/practice/components/ModuleCrumbs";
import { QuestionList } from "@/features/practice/components/QuestionList";
import { QuestionPagination } from "@/features/practice/components/QuestionPagination";
import { listQuestions } from "@/features/practice/service";

type Params = Promise<{ courseId: string; moduleId: string }>;
type SearchParams = Promise<{ page?: string | string[] }>;

export default async function QuestionsPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<React.JSX.Element> {
  const [{ courseId, moduleId }, { page }] = await Promise.all([params, searchParams]);
  const user = await requirePageAdmin();
  const t = await getTranslations("practice");
  const courseModule = await getModule(user.id, courseId, moduleId).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const crumbs = { courseId, courseTitle: courseModule.courseTitle, moduleId, moduleTitle: courseModule.title };
  const questionsHref = `/courses/${courseId}/modules/${moduleId}/questions`;
  const questions = await listQuestions(user.id, moduleId, page);
  const actions = (
    <div className="flex flex-wrap gap-2">
      <Button asChild className="h-11 px-4">
        <Link href={`${questionsHref}/new`}>
          <PlusIcon aria-hidden="true" />
          {t("addQuestion")}
        </Link>
      </Button>
      <Button asChild variant="outline" className="h-11 px-4">
        <Link href={`${questionsHref}/import`}>
          <UploadIcon aria-hidden="true" />
          {t("import")}
        </Link>
      </Button>
    </div>
  );
  return (
    <div className="flex flex-col gap-6">
      <ModuleCrumbs {...crumbs} extra={[{ label: t("questions") }]} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("questions")}</h1>
          <p className="text-muted-foreground">{t("questionCount", { count: questions.total })}</p>
        </div>
        {questions.total > 0 ? actions : null}
      </div>
      {questions.total === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-8">
          <p className="max-w-prose text-muted-foreground">{t("emptyQuestions")}</p>
          {actions}
        </div>
      ) : (
        <>
          <QuestionList base={questionsHref} questions={questions.rows} offset={questions.offset} />
          <QuestionPagination base={questionsHref} page={questions.page} pageCount={questions.pageCount} />
        </>
      )}
    </div>
  );
}
