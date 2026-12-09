import { ArrowLeftIcon, ArrowRightIcon, ListChecksIcon, PencilIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { CompletionToggle } from "@/features/courses/components/CompletionToggle";
import { Markdown } from "@/components/Markdown";
import { getModule, NotFoundError } from "@/features/courses/service";
import { countPracticeQuestions } from "@/features/practice/service";
import { requirePageUser } from "@/lib/auth";

type Params = Promise<{ courseId: string; moduleId: string }>;

export default async function ModulePage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { courseId, moduleId } = await params;
  const user = await requirePageUser();
  const t = await getTranslations("courses");
  const tp = await getTranslations("practice");
  const courseModule = await getModule(user.id, courseId, moduleId).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const base = `/courses/${courseModule.courseId}`;
  const moduleBase = `${base}/modules/${courseModule.id}`;
  const questionCount = await countPracticeQuestions(user.id, courseModule.id);
  return (
    <article className="flex flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[
          { label: t("title"), href: "/courses" },
          { label: courseModule.courseTitle, href: base },
          { label: courseModule.title },
        ]}
      />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="min-w-0 flex-1 basis-80 font-heading text-3xl font-semibold tracking-tight">
          {courseModule.title}
        </h1>
        <div className="flex flex-wrap gap-2">
          {questionCount > 0 ? (
            <Button asChild className="h-11 px-4">
              <Link href={`${moduleBase}/practice`}>
                <PlayIcon aria-hidden="true" />
                {tp("practise", { count: questionCount })}
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" className="h-11 px-4">
            <Link href={`${moduleBase}/questions`}>
              <ListChecksIcon aria-hidden="true" />
              {tp("questions")}
            </Link>
          </Button>
          <CompletionToggle moduleId={courseModule.id} completed={courseModule.completed} />
          <Button asChild variant="outline" size="icon" className="size-11">
            <Link
              href={`${base}/modules/${courseModule.id}/edit`}
              aria-label={t("editItem", { title: courseModule.title })}
            >
              <PencilIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
      {/* BUG-02-b: notes read as plain page text — no card around them. */}
      <div className="border-t border-border pt-6">
        {courseModule.notes.trim() ? (
          <Markdown source={courseModule.notes} />
        ) : (
          <p className="text-muted-foreground">{t("noNotes")}</p>
        )}
      </div>
      <nav className="flex flex-wrap justify-between gap-3" aria-label={t("modules")}>
        {courseModule.previous ? (
          <Link
            href={`${base}/modules/${courseModule.previous.id}`}
            className="flex min-h-11 items-center gap-2 font-medium text-primary hover:underline"
          >
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            <span>
              <span className="sr-only">{t("previous")}: </span>
              {courseModule.previous.title}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {courseModule.next ? (
          <Link
            href={`${base}/modules/${courseModule.next.id}`}
            className="flex min-h-11 items-center gap-2 font-medium text-primary hover:underline"
          >
            <span>
              <span className="sr-only">{t("next")}: </span>
              {courseModule.next.title}
            </span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </nav>
    </article>
  );
}
