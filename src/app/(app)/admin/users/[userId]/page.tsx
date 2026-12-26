import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ResetPasswordDialog } from "@/features/admin/components/ResetPasswordDialog";
import { StudentResultsTable } from "@/features/admin/components/StudentResultsTable";
import { getStudentResults, StudentNotFoundError } from "@/features/admin/service";
import { requirePageAdmin } from "@/lib/auth";
import { studentsSectionOn } from "@/lib/sections";

type Params = Promise<{ userId: string }>;

export default async function StudentPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { userId } = await params;
  if (!studentsSectionOn()) notFound();
  await requirePageAdmin();
  const [t, data] = await Promise.all([
    getTranslations("admin"),
    getStudentResults(userId, await getLocale()).catch((error: unknown) => {
      if (error instanceof StudentNotFoundError) notFound();
      throw error;
    }),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[{ label: t("title"), href: "/admin/users" }, { label: data.student.name || data.student.login }]}
      />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{data.student.name || t("noName")}</h1>
          <p className="break-all font-mono text-muted-foreground">{data.student.login}</p>
        </div>
        <ResetPasswordDialog student={data.student} />
      </div>
      <section className="flex flex-col gap-3" aria-labelledby="results-heading">
        <h2 id="results-heading" className="font-heading text-xl font-semibold">
          {t("resultsHeading")}
        </h2>
        <StudentResultsTable data={data} />
      </section>
    </div>
  );
}
