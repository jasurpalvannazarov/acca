import { PencilIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { AttemptHistory } from "@/features/mock-exams/components/AttemptHistory";
import { DeleteMockExamButton } from "@/features/mock-exams/components/DeleteMockExamButton";
import { StartAttemptButton } from "@/features/mock-exams/components/StartAttemptButton";
import { getMockExam, NotFoundError } from "@/features/mock-exams/service";
import { requirePageUser } from "@/lib/auth";
import { Original, Translation } from "@/components/Translation";

type Params = Promise<{ examId: string }>;

export default async function MockExamPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { examId } = await params;
  const user = await requirePageUser();
  const canEdit = user.role === "admin";
  const [t, exam] = await Promise.all([
    getTranslations("mockExams"),
    getMockExam(user.id, examId, await getLocale()).catch((error: unknown) => {
      if (error instanceof NotFoundError) notFound();
      throw error;
    }),
  ]);
  const running = exam.attempts.some((a) => a.inProgress);
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[{ label: t("title"), href: "/mock-exams" }, { label: exam.title }]}
      />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-80">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            <Original text={exam.title} translated={exam.titleTr} />
            <Translation text={exam.titleTr} className="text-base" />
          </h1>
          <p className="text-muted-foreground">
            {t(exam.untimed ? "detail.infoUntimed" : "detail.info", {
              course: exam.courseTitle,
              count: exam.questionCount,
              marks: exam.totalMarks,
              minutes: exam.durationMinutes,
              pass: exam.passPercent,
            })}
          </p>
          {exam.archived ? <p className="mt-2 max-w-prose">{t("detail.archived")}</p> : null}
          <p className="text-sm text-muted-foreground">
            {exam.sections.map((s) => t("detail.sectionCount", { section: s.section, count: s.count })).join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {exam.archived ? null : <StartAttemptButton examId={exam.id} resume={running} />}
          {!canEdit || exam.untimed || exam.archived ? null : (
            <Button asChild variant="outline" size="icon" className="size-11">
              <Link href={`/mock-exams/${exam.id}/edit`} aria-label={t("editItem", { title: exam.title })}>
                <PencilIcon aria-hidden="true" />
              </Link>
            </Button>
          )}
          {!canEdit || exam.seeded ? null : <DeleteMockExamButton exam={exam} redirectTo="/mock-exams" />}
        </div>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl font-semibold">{t("detail.history")}</h2>
        <AttemptHistory examId={exam.id} attempts={exam.attempts} />
      </section>
    </div>
  );
}
