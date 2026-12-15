import { PencilIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { DeleteMockExamButton } from "@/features/mock-exams/components/DeleteMockExamButton";
import type { MockExamSummary } from "@/features/mock-exams/schema";
import { Original, Translation } from "@/components/Translation";

/** Rows of mock exams or section tests: title, course, size, best score, edit and delete. */
export async function MockExamRows({
  exams,
  canEdit,
}: {
  exams: MockExamSummary[];
  canEdit: boolean;
}): Promise<React.JSX.Element> {
  const t = await getTranslations("mockExams");
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
      {exams.map((exam) => (
        <li key={exam.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 md:px-6">
          <div className="min-w-0 flex-1 basis-64">
            <Link href={`/mock-exams/${exam.id}`} className="font-semibold hover:underline">
              <Original text={exam.title} translated={exam.titleTr} />
            </Link>
            <Translation text={exam.titleTr} />
            <p className="text-sm text-muted-foreground">
              {exam.courseTitle} · {t("questionCount", { count: exam.questionCount })} ·{" "}
              {exam.kind === "TOPIC_TEST" ? t("noTimeLimit") : t("minutes", { count: exam.durationMinutes })}
            </p>
          </div>
          <span className="min-w-40 text-sm tabular-nums text-muted-foreground">
            {exam.bestPercent === null ? t("notTaken") : t("bestScore", { percent: exam.bestPercent })}
          </span>
          <div className="flex gap-2">
            {!canEdit || exam.kind === "TOPIC_TEST" ? null : (
              <Button asChild variant="outline" size="icon" className="size-11">
                <Link href={`/mock-exams/${exam.id}/edit`} aria-label={t("editItem", { title: exam.title })}>
                  <PencilIcon aria-hidden="true" />
                </Link>
              </Button>
            )}
            {!canEdit || exam.seeded ? null : <DeleteMockExamButton exam={exam} />}
          </div>
        </li>
      ))}
    </ul>
  );
}
