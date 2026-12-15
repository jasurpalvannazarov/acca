import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { MockExamRows } from "@/features/mock-exams/components/MockExamRows";
import type { MockExamSummary } from "@/features/mock-exams/schema";

/** `canEdit`: the admin builds, edits and deletes exams; a student only sits them (FEAT-14). */
export async function MockExamList({
  exams,
  canEdit,
}: {
  exams: MockExamSummary[];
  canEdit: boolean;
}): Promise<React.JSX.Element> {
  const t = await getTranslations("mockExams");

  if (exams.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-8">
        <p className="max-w-prose text-muted-foreground">{canEdit ? t("empty") : t("emptyStudent")}</p>
        {canEdit ? (
          <Button asChild className="h-11 px-5">
            <Link href="/mock-exams/new">{t("newExam")}</Link>
          </Button>
        ) : null}
      </div>
    );
  }

  const groups = [
    {
      kind: "SECTION_TEST" as const,
      heading: t("sectionTests"),
      exams: exams.filter((e) => e.kind === "SECTION_TEST"),
    },
    { kind: "MOCK" as const, heading: t("fullMocks"), exams: exams.filter((e) => e.kind === "MOCK") },
    { kind: "TOPIC_TEST" as const, heading: t("topicTests"), exams: exams.filter((e) => e.kind === "TOPIC_TEST") },
  ].filter((group) => group.exams.length > 0);

  return (
    <div className="flex flex-col gap-8">
      {groups.map((group) => (
        <section key={group.kind} aria-labelledby={`exams-${group.kind}`} className="flex flex-col gap-3">
          <h2 id={`exams-${group.kind}`} className="font-heading text-xl font-semibold">
            {group.heading}
          </h2>
          <MockExamRows exams={group.exams} canEdit={canEdit} />
        </section>
      ))}
    </div>
  );
}
