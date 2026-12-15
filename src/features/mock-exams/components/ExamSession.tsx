"use client";

// Client component: the exam screen — server-timed countdown, answers saved as the owner goes, navigation, submit.
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { saveAnswerAction, submitAttemptAction } from "@/features/mock-exams/actions";
import { CasePanel, ExamQuestionView } from "@/features/mock-exams/components/ExamQuestionView";
import {
  formatClock,
  SECTIONS,
  type AttemptSession,
  type ExamQuestion,
  type SavedAnswer,
} from "@/features/mock-exams/schema";
import { cn } from "@/lib/utils";

const TYPING_DELAY_MS = 700;
type SaveState = "idle" | "saving" | "saved" | "failed";

const isAnswered = (answer: SavedAnswer | undefined): boolean =>
  Boolean(
    answer &&
    (answer.optionIds.length > 0 || answer.number?.trim() || answer.text?.trim() || answer.rows.some((r) => r.trim())),
  );

export function ExamSession({ session }: { session: AttemptSession }): React.JSX.Element {
  const t = useTranslations("mockExams");
  const router = useRouter();
  const { attemptId, examId, questions } = session;
  const [answers, setAnswers] = useState<Record<string, SavedAnswer>>(() =>
    Object.fromEntries(questions.map((q) => [q.id, q.answer])),
  );
  // One screen per numbered question: a multi-task case is one screen with all its parts (FA: 35 + 2 = 37).
  const screens = useMemo(() => {
    const list: ExamQuestion[][] = [];
    for (const q of questions) {
      const last = list[list.length - 1];
      if (last && last[0]?.number === q.number) last.push(q);
      else list.push([q]);
    }
    return list;
  }, [questions]);
  const [index, setIndex] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [submitting, startSubmit] = useTransition();
  // The server clock decides; the offset keeps the display honest when the device clock is off.
  const [offset] = useState(() => new Date(session.serverNow).getTime() - Date.now());
  const endsAt = new Date(session.endsAt).getTime();
  const [remaining, setRemaining] = useState(() => Math.max(0, endsAt - (Date.now() + offset)));
  const pending = useRef(new Map<string, SavedAnswer>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submitted = useRef(false);

  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    const batch = [...pending.current.entries()];
    pending.current.clear();
    if (batch.length === 0) return true;
    setSaveState("saving");
    const results = await Promise.all(
      batch.map(([questionId, answer]) =>
        saveAnswerAction(attemptId, {
          questionId,
          optionIds: answer.optionIds,
          number: answer.number,
          text: answer.text,
          rows: answer.rows,
        }),
      ),
    );
    const failed = results.find((r) => !r.success);
    if (failed?.error === "attemptClosed") return false;
    // Keep failed answers queued (unless already replaced) so the next save retries them.
    batch.forEach(([questionId, answer], i) => {
      if (!results[i]?.success && !pending.current.has(questionId)) pending.current.set(questionId, answer);
    });
    // Newer edits may be queued meanwhile: only say "saved" when nothing is waiting.
    setSaveState(failed ? "failed" : pending.current.size > 0 ? "saving" : "saved");
    return !failed;
  }, [attemptId]);

  const submit = useCallback((): void => {
    if (submitted.current) return;
    submitted.current = true;
    startSubmit(async () => {
      await flush();
      const result = await submitAttemptAction(attemptId);
      if (!result.success) {
        submitted.current = false;
        toast.error(t(`errors.${result.error ?? "generic"}`));
        return;
      }
      router.push(`/mock-exams/${examId}/attempts/${attemptId}/results`);
      router.refresh();
    });
  }, [attemptId, examId, flush, router, t]);

  useEffect(() => {
    // FEAT-12: topic tests run without a countdown; the server still closes them at the safety cap.
    if (session.untimed) return undefined;
    const tick = setInterval(() => {
      const left = Math.max(0, endsAt - (Date.now() + offset));
      setRemaining(left);
      if (left === 0) {
        clearInterval(tick);
        toast.info(t("exam.timeUp"));
        submit();
      }
    }, 1000);
    return () => clearInterval(tick);
  }, [endsAt, offset, submit, t, session.untimed]);

  function change(questionId: string, next: SavedAnswer, immediate: boolean): void {
    setAnswers((current) => ({ ...current, [questionId]: next }));
    pending.current.set(questionId, next);
    setSaveState("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        void flush().then((ok) => {
          if (!ok) submit();
        });
      },
      immediate ? 0 : TYPING_DELAY_MS,
    );
  }

  function go(next: number): void {
    void flush();
    setIndex(Math.min(Math.max(next, 0), screens.length - 1));
  }

  const screen = screens[index];
  const question = screen?.[0];
  if (!screen || !question) return <p className="text-muted-foreground">{t("errors.noQuestions")}</p>;
  const screenAnswered = (parts: ExamQuestion[]): boolean => parts.every((q) => isAnswered(answers[q.id]));
  const unanswered = screens.filter((parts) => !screenAnswered(parts)).length;
  const lowTime = remaining < 5 * 60_000;
  const saveText = { idle: "", saving: t("exam.saving"), saved: t("exam.saved"), failed: t("exam.saveFailed") }[
    saveState
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background py-3">
        {session.untimed ? (
          <span className="text-sm text-muted-foreground">{t("noTimeLimit")}</span>
        ) : (
          <div className="flex items-baseline gap-2">
            <span className="text-sm text-muted-foreground">{t("exam.timeLeft")}</span>
            <span
              role="timer"
              aria-live="off"
              className={cn("font-heading text-2xl font-semibold tabular-nums", lowTime ? "text-destructive" : null)}
            >
              {formatClock(remaining / 1000)}
            </span>
            {/* Announced once when the last five minutes start; the timer itself stays silent. */}
            <span className="sr-only" aria-live="polite">
              {lowTime && remaining > 0 ? t("exam.timeLow") : ""}
            </span>
          </div>
        )}
        <span
          className={cn("text-sm", saveState === "failed" ? "text-destructive" : "text-muted-foreground")}
          aria-live="polite"
        >
          {saveText}
        </span>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" className="h-11 px-5" disabled={submitting}>
              {submitting ? t("exam.submitting") : t("exam.submit")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("exam.submitTitle")}</AlertDialogTitle>
              <AlertDialogDescription>{t("exam.submitText", { unanswered })}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11">{t("exam.keepGoing")}</AlertDialogCancel>
              <AlertDialogAction className="h-11" onClick={submit}>
                {t("exam.submitConfirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <nav aria-label={t("exam.navLabel")} className="flex flex-col gap-3">
        {SECTIONS.filter((section) => questions.some((q) => q.section === section)).map((section) => (
          <div key={section} className="flex flex-wrap items-center gap-2">
            <span className="min-w-24 text-sm font-medium">{t("exam.sectionLabel", { section })}</span>
            {screens
              .filter((parts) => parts[0]?.section === section)
              .map((parts) => {
                const q = parts[0] as ExamQuestion;
                const answered = screenAnswered(parts);
                const current = q.number === question.number;
                return (
                  <Button
                    key={q.id}
                    type="button"
                    variant={current ? "default" : "outline"}
                    // Accent only for the current question; answered ones are neutral with a check (BUG-04-b).
                    className={cn("relative size-11 p-0 tabular-nums", !current && answered ? "bg-muted" : null)}
                    aria-current={current ? "step" : undefined}
                    aria-label={`${t("exam.goTo", { number: q.number })}${answered ? `, ${t("exam.answered")}` : ""}`}
                    onClick={() => go(q.number - 1)}
                  >
                    {q.number}
                    {!current && answered ? (
                      <CheckIcon
                        className="absolute top-0.5 right-0.5 size-3 text-muted-foreground"
                        aria-hidden="true"
                      />
                    ) : null}
                  </Button>
                );
              })}
          </div>
        ))}
      </nav>

      {screen.length === 1 ? (
        <ExamQuestionView
          key={question.id}
          question={question}
          total={screens.length}
          answer={answers[question.id] ?? question.answer}
          onChange={(next, immediate) => change(question.id, next, immediate)}
        />
      ) : (
        <div key={question.id} className="grid gap-5 lg:grid-cols-2">
          <CasePanel question={question} />
          <div className="flex flex-col gap-4">
            {screen.map((part) => (
              <ExamQuestionView
                key={part.id}
                question={part}
                total={screens.length}
                showCase={false}
                answer={answers[part.id] ?? part.answer}
                onChange={(next, immediate) => change(part.id, next, immediate)}
              />
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          className="h-11 px-5"
          disabled={index === 0}
          onClick={() => go(index - 1)}
        >
          <ChevronLeftIcon aria-hidden="true" />
          {t("exam.previous")}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 px-5"
          disabled={index === screens.length - 1}
          onClick={() => go(index + 1)}
        >
          {t("exam.next")}
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
