import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { MockExamForm } from "@/features/mock-exams/components/MockExamForm";
import { getCourseBanks, getMockExamForEdit, NotFoundError, ReadOnlyExamError } from "@/features/mock-exams/service";
import { requirePageAdmin } from "@/lib/auth";

type Params = Promise<{ examId: string }>;

export default async function EditMockExamPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { examId } = await params;
  const user = await requirePageAdmin();
  const [t, banks, exam] = await Promise.all([
    getTranslations("mockExams"),
    getCourseBanks(user.id),
    getMockExamForEdit(user.id, examId).catch((error: unknown) => {
      if (error instanceof NotFoundError) notFound();
      // BUG-12-a: topic tests are not edited; show the test instead.
      if (error instanceof ReadOnlyExamError) redirect(`/mock-exams/${examId}`);
      throw error;
    }),
  ]);
  const { locked, ...values } = exam;
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[
          { label: t("title"), href: "/mock-exams" },
          { label: values.title, href: `/mock-exams/${examId}` },
          { label: t("editExam") },
        ]}
      />
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("editExam")}</h1>
      <MockExamForm banks={banks} exam={{ id: examId, values, locked }} />
    </div>
  );
}
