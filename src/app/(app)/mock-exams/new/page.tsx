import { getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { MockExamForm } from "@/features/mock-exams/components/MockExamForm";
import { getCourseBanks } from "@/features/mock-exams/service";
import { requirePageAdmin } from "@/lib/auth";

export default async function NewMockExamPage(): Promise<React.JSX.Element> {
  const user = await requirePageAdmin();
  const [t, banks] = await Promise.all([getTranslations("mockExams"), getCourseBanks(user.id)]);
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[{ label: t("title"), href: "/mock-exams" }, { label: t("newExam") }]}
      />
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("newExam")}</h1>
      {banks.length === 0 ? <p className="text-muted-foreground">{t("noCourses")}</p> : <MockExamForm banks={banks} />}
    </div>
  );
}
