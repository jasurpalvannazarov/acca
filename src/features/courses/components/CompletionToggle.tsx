"use client";

// Client component: toggles the module's completion through a server action.
import { CheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setModuleCompletedAction } from "@/features/courses/actions";

export function CompletionToggle({ moduleId, completed }: { moduleId: string; completed: boolean }): React.JSX.Element {
  const t = useTranslations("courses");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function toggle(): void {
    startTransition(async () => {
      const result = await setModuleCompletedAction(moduleId, !completed);
      if (!result.success) {
        toast.error(t(`errors.${result.error ?? "generic"}`));
        return;
      }
      toast.success(completed ? t("markedIncomplete") : t("markedComplete"));
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant={completed ? "outline" : "default"}
      className="h-11 px-4"
      aria-pressed={completed}
      disabled={pending}
      onClick={toggle}
    >
      {completed ? <CheckIcon aria-hidden="true" className="text-success" /> : null}
      {completed ? t("markIncomplete") : t("markComplete")}
    </Button>
  );
}
