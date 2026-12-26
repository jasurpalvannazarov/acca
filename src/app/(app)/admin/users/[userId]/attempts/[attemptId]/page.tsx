import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Translation } from "@/components/Translation";
import { studentOfAttempt, StudentNotFoundError } from "@/features/admin/service";
import { ResultQuestionItem } from "@/features/mock-exams/components/ResultQuestionItem";
import { ResultsSummary } from "@/features/mock-exams/components/ResultsSummary";
import { getAttemptResult, NotFoundError } from "@/features/mock-exams/service";
import { requirePageAdmin } from "@/lib/auth";
import { studentsSectionOn } from "@/lib/sections";

type Params = Promise<{ userId: string; attemptId: string }>;

/** FEAT-14: the admin reads a student's result exactly as the student sees it, without any controls. */
export default async function StudentAttemptPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { userId, attemptId } = await params;
  if (!studentsSectionOn()) notFound();
  await requirePageAdmin();
  const student = await studentOfAttempt(userId, attemptId).catch((error: unknown) => {
    if (error instanceof StudentNotFoundError) notFound();
    throw error;
  });
  const [t, tm, result] = await Promise.all([
    getTranslations("admin"),
    getTranslations("mockExams"),
    getAttemptResult(student.id, attemptId, new Date(), await getLocale()).catch((error: unknown) => {
      if (error instanceof NotFoundError) notFound();
      throw error;
    }),
  ]);
  // An attempt still running has no result yet.
  if (!result) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[
          { label: t("title"), href: "/admin/users" },
          { label: student.name, href: `/admin/users/${student.id}` },
          { label: result.examTitle },
        ]}
      />
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        {tm("results.title", { title: result.examTitle })}
        <Translation text={result.examTitleTr} className="text-base" />
      </h1>
      <ResultsSummary result={result} />
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl font-semibold">{tm("results.questions")}</h2>
        <ol className="overflow-hidden rounded-lg border border-border bg-card">
          {result.questions.map((question, index) => (
            <ResultQuestionItem
              key={question.id}
              attemptId={attemptId}
              question={question}
              readOnly
              showCase={question.case !== null && question.case.id !== result.questions[index - 1]?.case?.id}
            />
          ))}
        </ol>
      </section>
    </div>
  );
}
