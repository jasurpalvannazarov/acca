import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { ResultQuestionItem } from "@/features/mock-exams/components/ResultQuestionItem";
import { ResultsSummary } from "@/features/mock-exams/components/ResultsSummary";
import { StartAttemptButton } from "@/features/mock-exams/components/StartAttemptButton";
import { getAttemptResult, NotFoundError } from "@/features/mock-exams/service";
import { requirePageUser } from "@/lib/auth";
import { Translation } from "@/components/Translation";

type Params = Promise<{ examId: string; attemptId: string }>;

export default async function ResultsPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { examId, attemptId } = await params;
  const user = await requirePageUser();
  const [t, result] = await Promise.all([
    getTranslations("mockExams"),
    getAttemptResult(user.id, attemptId, new Date(), await getLocale()).catch((error: unknown) => {
      if (error instanceof NotFoundError) notFound();
      throw error;
    }),
  ]);
  if (!result) redirect(`/mock-exams/${examId}/attempts/${attemptId}`);
  if (result.examId !== examId) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[
          { label: t("title"), href: "/mock-exams" },
          { label: result.examTitle, href: `/mock-exams/${examId}` },
          { label: t("detail.view") },
        ]}
      />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          {t("results.title", { title: result.examTitle })}
          <Translation text={result.examTitleTr} className="text-base" />
        </h1>
        <div className="flex flex-wrap gap-2">
          {result.archived ? null : <StartAttemptButton examId={examId} resume={false} />}
          <Button asChild variant="outline" className="h-11 px-5">
            <Link href={`/mock-exams/${examId}`}>{t("results.backToExam")}</Link>
          </Button>
        </div>
      </div>
      <ResultsSummary result={result} />
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl font-semibold">{t("results.questions")}</h2>
        <ol className="overflow-hidden rounded-lg border border-border bg-card">
          {result.questions.map((question, index) => (
            <ResultQuestionItem
              key={question.id}
              attemptId={attemptId}
              question={question}
              showCase={question.case !== null && question.case.id !== result.questions[index - 1]?.case?.id}
            />
          ))}
        </ol>
      </section>
    </div>
  );
}
