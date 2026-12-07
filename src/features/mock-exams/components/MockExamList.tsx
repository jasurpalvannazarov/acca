import { PencilIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { DeleteMockExamButton } from "@/features/mock-exams/components/DeleteMockExamButton";
import type { MockExamSummary } from "@/features/mock-exams/schema";

export async function MockExamList({ exams }: { exams: MockExamSummary[] }): Promise<React.JSX.Element> {
  const t = await getTranslations("mockExams");

  if (exams.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-8">
        <p className="max-w-prose text-muted-foreground">{t("empty")}</p>
        <Button asChild className="h-11 px-5">
          <Link href="/mock-exams/new">{t("newExam")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
      {exams.map((exam) => (
        <li key={exam.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 md:px-6">
          <div className="min-w-0 flex-1 basis-64">
            <Link href={`/mock-exams/${exam.id}`} className="font-semibold hover:underline">
              {exam.title}
            </Link>
            <p className="text-sm text-muted-foreground">
              {exam.courseTitle} · {t("questionCount", { count: exam.questionCount })} ·{" "}
              {t("minutes", { count: exam.durationMinutes })}
            </p>
          </div>
          <span className="min-w-40 text-sm tabular-nums text-muted-foreground">
            {exam.bestPercent === null ? t("notTaken") : t("bestScore", { percent: exam.bestPercent })}
          </span>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="icon" className="size-11">
              <Link href={`/mock-exams/${exam.id}/edit`} aria-label={t("editItem", { title: exam.title })}>
                <PencilIcon aria-hidden="true" />
              </Link>
            </Button>
            <DeleteMockExamButton exam={exam} />
          </div>
        </li>
      ))}
    </ul>
  );
}
