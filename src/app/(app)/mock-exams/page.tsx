import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { MockExamList } from "@/features/mock-exams/components/MockExamList";
import { listMockExams } from "@/features/mock-exams/service";
import { requirePageUser } from "@/lib/auth";

export default async function MockExamsPage(): Promise<React.JSX.Element> {
  const user = await requirePageUser();
  const canEdit = user.role === "admin";
  const [t, exams] = await Promise.all([getTranslations("mockExams"), listMockExams(user.id, await getLocale())]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        {exams.length > 0 && canEdit ? (
          <Button asChild className="h-11 px-4">
            <Link href="/mock-exams/new">
              <PlusIcon aria-hidden="true" />
              {t("newExam")}
            </Link>
          </Button>
        ) : null}
      </div>
      <MockExamList exams={exams} canEdit={canEdit} />
    </div>
  );
}
