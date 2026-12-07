"use client";

// Client component: starts (or resumes) an attempt on the server, then opens the exam screen.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { startAttemptAction } from "@/features/mock-exams/actions";

export function StartAttemptButton({ examId, resume }: { examId: string; resume: boolean }): React.JSX.Element {
  const t = useTranslations("mockExams");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function start(): void {
    startTransition(async () => {
      const result = await startAttemptAction(examId);
      if (!result.success || !result.data) {
        toast.error(t(`errors.${result.error ?? "generic"}`));
        return;
      }
      router.push(`/mock-exams/${examId}/attempts/${result.data.id}`);
    });
  }

  return (
    <Button type="button" className="h-11 px-5" disabled={pending} onClick={start}>
      {pending ? t("detail.starting") : resume ? t("detail.resume") : t("detail.start")}
    </Button>
  );
}
