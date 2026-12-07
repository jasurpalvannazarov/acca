"use client";

// Client component: wires the mock exam delete action to the shared confirm dialog.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { deleteMockExamAction } from "@/features/mock-exams/actions";

type Props = { exam: { id: string; title: string }; redirectTo?: string };

export function DeleteMockExamButton({ exam, redirectTo }: Props): React.JSX.Element {
  const t = useTranslations("mockExams");
  const router = useRouter();

  async function remove(): Promise<boolean> {
    const result = await deleteMockExamAction(exam.id);
    if (!result.success) {
      toast.error(t(`errors.${result.error ?? "generic"}`));
      return false;
    }
    toast.success(t("deleted"));
    if (redirectTo) router.push(redirectTo);
    else router.refresh();
    return true;
  }

  return (
    <ConfirmDeleteButton
      label={t("deleteItem", { title: exam.title })}
      title={t("deleteTitle", { title: exam.title })}
      description={t("deleteText")}
      onConfirm={remove}
    />
  );
}
