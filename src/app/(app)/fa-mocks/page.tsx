import { getLocale, getTranslations } from "next-intl/server";
import { MockExamRows } from "@/features/mock-exams/components/MockExamRows";
import { listMockExams } from "@/features/mock-exams/service";
import { requirePageAdmin } from "@/lib/auth";

/** FEAT-15: the admin's own new FA mocks (FA new mock 1…10), never shown to students. */
export default async function FaMocksPage(): Promise<React.JSX.Element> {
  const user = await requirePageAdmin();
  const [t, exams] = await Promise.all([
    getTranslations("faMocks"),
    listMockExams(user.id, await getLocale(), "private"),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>
      {exams.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8">
          <p className="max-w-prose text-muted-foreground">{t("empty")}</p>
        </div>
      ) : (
        <MockExamRows exams={exams} canEdit />
      )}
    </div>
  );
}
