"use client";

// Client component: deletes one attempt of an exam after confirmation; the exam itself stays.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { deleteAttemptAction } from "@/features/mock-exams/actions";

type Props = { attemptId: string; when: string };

export function DeleteAttemptButton({ attemptId, when }: Props): React.JSX.Element {
  const t = useTranslations("mockExams");
  const router = useRouter();

  async function remove(): Promise<boolean> {
    const result = await deleteAttemptAction(attemptId);
    if (!result.success) {
      toast.error(t(`errors.${result.error ?? "generic"}`));
      return false;
    }
    toast.success(t("attemptDeleted"));
    router.refresh();
    return true;
  }

  return (
    <ConfirmDeleteButton
      label={t("deleteAttempt", { when })}
      title={t("deleteAttemptTitle")}
      description={t("deleteAttemptText")}
      onConfirm={remove}
    />
  );
}
