"use client";

// Client component: wires the course delete action to the confirm dialog.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { deleteCourseAction } from "@/features/courses/actions";
import { ConfirmDeleteButton } from "@/features/courses/components/ConfirmDeleteButton";

export function DeleteCourseButton({ course, redirectTo }: { course: { id: string; title: string }; redirectTo?: string }): React.JSX.Element {
  const t = useTranslations("courses");
  const router = useRouter();

  async function remove(): Promise<boolean> {
    const result = await deleteCourseAction(course.id);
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
      label={t("deleteItem", { title: course.title })}
      title={t("deleteCourseTitle", { title: course.title })}
      description={t("deleteCourseText")}
      onConfirm={remove}
    />
  );
}
