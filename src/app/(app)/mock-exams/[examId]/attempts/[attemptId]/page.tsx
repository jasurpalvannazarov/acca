import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { ExamSession } from "@/features/mock-exams/components/ExamSession";
import { getAttemptSession, NotFoundError } from "@/features/mock-exams/service";
import { requirePageUser } from "@/lib/auth";
import { Original, Translation } from "@/components/Translation";

type Params = Promise<{ examId: string; attemptId: string }>;

export default async function AttemptPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { examId, attemptId } = await params;
  const user = await requirePageUser();
  const session = await getAttemptSession(user.id, attemptId, new Date(), await getLocale()).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  // Submitted (or just submitted because time ran out): show the results instead.
  if (!session) redirect(`/mock-exams/${examId}/attempts/${attemptId}/results`);
  if (session.examId !== examId) notFound();
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        <Original text={session.examTitle} translated={session.examTitleTr} />
        <Translation text={session.examTitleTr} className="text-base" />
      </h1>
      <ExamSession session={session} />
    </div>
  );
}
