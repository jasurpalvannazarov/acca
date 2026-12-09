"use client";

// Client component: move, edit and delete controls for one module row.
import { ArrowDownIcon, ArrowUpIcon, PencilIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteModuleAction, moveModuleAction } from "@/features/courses/actions";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";

type Props = { courseId: string; courseModule: { id: string; title: string }; isFirst: boolean; isLast: boolean };

export function ModuleRowActions({ courseId, courseModule, isFirst, isLast }: Props): React.JSX.Element {
  const t = useTranslations("courses");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function move(direction: "up" | "down"): void {
    startTransition(async () => {
      const result = await moveModuleAction(courseModule.id, direction);
      if (!result.success) {
        toast.error(t(`errors.${result.error ?? "generic"}`));
        return;
      }
      toast.success(t("moved"));
      router.refresh();
    });
  }

  async function remove(): Promise<boolean> {
    const result = await deleteModuleAction(courseModule.id);
    if (!result.success) {
      toast.error(t(`errors.${result.error ?? "generic"}`));
      return false;
    }
    toast.success(t("deleted"));
    router.refresh();
    return true;
  }

  return (
    <div className="flex gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-11"
        aria-label={t("moveUp", { title: courseModule.title })}
        disabled={isFirst || pending}
        onClick={() => move("up")}
      >
        <ArrowUpIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-11"
        aria-label={t("moveDown", { title: courseModule.title })}
        disabled={isLast || pending}
        onClick={() => move("down")}
      >
        <ArrowDownIcon aria-hidden="true" />
      </Button>
      <Button asChild variant="outline" size="icon" className="size-11">
        <Link
          href={`/courses/${courseId}/modules/${courseModule.id}/edit`}
          aria-label={t("editItem", { title: courseModule.title })}
        >
          <PencilIcon aria-hidden="true" />
        </Link>
      </Button>
      <ConfirmDeleteButton
        label={t("deleteItem", { title: courseModule.title })}
        title={t("deleteModuleTitle", { title: courseModule.title })}
        description={t("deleteModuleText")}
        onConfirm={remove}
      />
    </div>
  );
}
