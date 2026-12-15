import { ArrowLeftIcon, ArrowRightIcon, ListChecksIcon, PencilIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { CompletionToggle } from "@/features/courses/components/CompletionToggle";
import { Markdown } from "@/components/Markdown";
import { splitLessonTitle } from "@/features/courses/schema";
import { getModule, NotFoundError } from "@/features/courses/service";
import { countPracticeQuestions, PRACTICE_ROUND } from "@/features/practice/service";
import { isLocale } from "@/i18n/locales";
import { requirePageUser } from "@/lib/auth";
import { Original, Translation } from "@/components/Translation";

type Params = Promise<{ courseId: string; moduleId: string }>;

export default async function ModulePage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { courseId, moduleId } = await params;
  const user = await requirePageUser();
  // FEAT-14: the question list (with answers) and editing are the admin's; a student practises and reads.
  const canEdit = user.role === "admin";
  const t = await getTranslations("courses");
  const tp = await getTranslations("practice");
  const locale = await getLocale();
  const courseModule = await getModule(user.id, courseId, moduleId, isLocale(locale) ? locale : undefined).catch(
    (error: unknown) => {
      if (error instanceof NotFoundError) notFound();
      throw error;
    },
  );
  const lesson = courseModule.lesson ? splitLessonTitle(courseModule.lesson) : null;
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
        <div className="min-w-0 flex-1 basis-80">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            <Original text={courseModule.title} translated={courseModule.titleTr} />
            <Translation text={courseModule.titleTr} className="text-base" />
          </h1>
          {/* The lesson title is shown only when it adds something (a topic lesson repeats the topic name). */}
          {lesson?.title &&
          ![courseModule.title, courseModule.titleTr ?? ""].some((t) => t.startsWith(lesson.title ?? "")) ? (
            <p className="mt-1 text-lg text-muted-foreground">{lesson.title}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {questionCount > 0 ? (
            <Button asChild className="h-11 px-4">
              <Link href={`${moduleBase}/practice`}>
                <PlayIcon aria-hidden="true" />
                {tp("practise", { count: Math.min(questionCount, PRACTICE_ROUND) })}
              </Link>
            </Button>
          ) : null}
          {canEdit ? (
            <Button asChild variant="outline" className="h-11 px-4">
              <Link href={`${moduleBase}/questions`}>
                <ListChecksIcon aria-hidden="true" />
                {tp("questions")}
              </Link>
            </Button>
          ) : null}
          <CompletionToggle moduleId={courseModule.id} completed={courseModule.completed} />
          {canEdit ? (
            <Button asChild variant="outline" size="icon" className="size-11">
              <Link
                href={`${base}/modules/${courseModule.id}/edit`}
                aria-label={t("editItem", { title: courseModule.title })}
              >
                <PencilIcon aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
      {/* BUG-02-b: notes read as plain page text — no card around them. */}
      <div className="flex flex-col gap-8 border-t border-border pt-6">
        {lesson ? <Markdown source={lesson.body} /> : null}
        {courseModule.notes.trim() ? (
          <section aria-labelledby="own-notes" className="flex flex-col gap-3">
            {courseModule.lesson ? (
              <h2 id="own-notes" className="font-heading text-xl font-semibold">
                {t("ownNotes")}
              </h2>
            ) : null}
            <Markdown source={courseModule.notes} />
          </section>
        ) : null}
        {!courseModule.lesson && !courseModule.notes.trim() ? (
          <p className="text-muted-foreground">{t("noNotes")}</p>
        ) : null}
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
              <Original text={courseModule.previous.title} translated={courseModule.previous.titleTr} />
              <Translation text={courseModule.previous.titleTr} />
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
              <Original text={courseModule.next.title} translated={courseModule.next.titleTr} />
              <Translation text={courseModule.next.titleTr} />
            </span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </nav>
    </article>
  );
}
