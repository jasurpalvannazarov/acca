"use client";

// Client component: the countdown uses the browser's local date, so it is computed in the browser, not on the server.
import { useFormatter, useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ExamDatePicker } from "@/features/dashboard/components/ExamDatePicker";
import { countdown, localDate } from "@/features/dashboard/schema";

const noSubscribe = (): (() => void) => () => undefined;

export function ExamCountdown({ examDate }: { examDate: string | null }): React.JSX.Element {
  const t = useTranslations("dashboard.countdown");
  const format = useFormatter();
  // Today in the browser's time zone; null during server rendering (shown as a skeleton for a moment).
  const today = useSyncExternalStore(
    noSubscribe,
    () => localDate(new Date()),
    () => null,
  );
  const state = today ? countdown(examDate, today) : null;
  const date = examDate
    ? format.dateTime(new Date(`${examDate}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" })
    : "";

  return (
    <section
      aria-labelledby="countdown-heading"
      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-5 md:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="countdown-heading" className="text-sm font-medium text-muted-foreground">
          {t("heading")}
        </h2>
        {!state ? (
          <Skeleton className="h-8 w-48" />
        ) : state.kind === "future" ? (
          <p>
            <span className="font-heading text-3xl font-semibold tabular-nums">
              {t("daysLeft", { days: state.days })}
            </span>{" "}
            <span className="text-muted-foreground">{t("until", { date })}</span>
          </p>
        ) : state.kind === "today" ? (
          <p className="font-heading text-3xl font-semibold">{t("today")}</p>
        ) : state.kind === "past" ? (
          <p className="text-muted-foreground">{t("past", { date, days: state.days })}</p>
        ) : (
          <p className="text-muted-foreground">{t("none")}</p>
        )}
      </div>
      <ExamDatePicker examDate={examDate} />
    </section>
  );
}
