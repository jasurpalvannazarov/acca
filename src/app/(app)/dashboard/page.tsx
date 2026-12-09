import { getLocale, getTranslations } from "next-intl/server";
import { EmptyDashboard } from "@/features/dashboard/components/EmptyDashboard";
import { CourseProgressList } from "@/features/dashboard/components/CourseProgressList";
import { ExamCountdown } from "@/features/dashboard/components/ExamCountdown";
import { RecentScores } from "@/features/dashboard/components/RecentScores";
import { WeakAreas } from "@/features/dashboard/components/WeakAreas";
import { getDashboard } from "@/features/dashboard/service";
import { requirePageUser } from "@/lib/auth";

export default async function DashboardPage(): Promise<React.JSX.Element> {
  const user = await requirePageUser();
  const [t, data] = await Promise.all([getTranslations("dashboard"), getDashboard(user.id, await getLocale())]);
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>
      <ExamCountdown examDate={data.examDate} />
      {data.courses.length === 0 ? (
        <EmptyDashboard />
      ) : (
        <>
          <CourseProgressList courses={data.courses} />
          <div className="grid gap-8 lg:grid-cols-2">
            <RecentScores scores={data.recentScores} />
            <WeakAreas areas={data.weakAreas} />
          </div>
        </>
      )}
    </div>
  );
}
