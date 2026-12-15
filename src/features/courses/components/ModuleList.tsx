import { CheckCircle2Icon, CircleIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { ModuleRowActions } from "@/features/courses/components/ModuleRowActions";
import type { ModuleSummary } from "@/features/courses/schema";
import { Original, Translation } from "@/components/Translation";

export async function ModuleList({
  courseId,
  modules,
  canEdit,
}: {
  courseId: string;
  modules: ModuleSummary[];
  /** FEAT-14: only the admin adds, edits, moves and deletes modules. */
  canEdit: boolean;
}): Promise<React.JSX.Element> {
  const t = await getTranslations("courses");

  if (modules.length === 0) {
    // Empty state = one sentence + the page's one primary action (ui.md §7 list recipe, BUG-02-a).
    return (
      <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-6">
        <p className="max-w-prose text-muted-foreground">{t("emptyModules")}</p>
        {canEdit ? (
          <Button asChild className="h-11 px-4">
            <Link href={`/courses/${courseId}/modules/new`}>
              <PlusIcon aria-hidden="true" />
              {t("newModule")}
            </Link>
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
      {modules.map((courseModule, index) => (
        <li key={courseModule.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-6">
          <span className="w-8 text-sm font-semibold tabular-nums text-muted-foreground">{index + 1}</span>
          <div className="flex min-w-0 flex-1 basis-56 items-center gap-2">
            {courseModule.completed ? (
              <CheckCircle2Icon className="size-5 shrink-0 text-success" aria-label={t("completedState")} />
            ) : (
              <CircleIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            )}
            <Link href={`/courses/${courseId}/modules/${courseModule.id}`} className="font-medium hover:underline">
              <Original text={courseModule.title} translated={courseModule.titleTr} />
              <Translation text={courseModule.titleTr} />
            </Link>
          </div>
          {canEdit ? (
            <ModuleRowActions
              courseId={courseId}
              courseModule={{ id: courseModule.id, title: courseModule.title }}
              isFirst={index === 0}
              isLast={index === modules.length - 1}
            />
          ) : null}
        </li>
      ))}
    </ol>
  );
}
