"use client";

// Client component: wires the delete action to the shared confirm dialog.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { deleteQuestionAction } from "@/features/practice/actions";

export function DeleteQuestionButton({
  questionId,
  number,
}: {
  questionId: string;
  number: number;
}): React.JSX.Element {
  const t = useTranslations("practice");
  const router = useRouter();

  async function remove(): Promise<boolean> {
    const result = await deleteQuestionAction(questionId);
    if (!result.success) {
      toast.error(t(`errors.${result.error ?? "generic"}`));
      return false;
    }
    toast.success(t("deleted"));
    router.refresh();
    return true;
  }

  return (
    <ConfirmDeleteButton
      label={t("deleteItem", { number })}
      title={t("deleteTitle")}
      description={t("deleteText")}
      onConfirm={remove}
    />
  );
}
