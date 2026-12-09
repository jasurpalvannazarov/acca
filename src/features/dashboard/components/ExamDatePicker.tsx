"use client";

// Client component: picks (or clears) the exam date in a popover calendar and saves it on the server.
import { CalendarIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { enUS, ru, uz } from "react-day-picker/locale";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { setExamDateAction } from "@/features/dashboard/actions";

/** "YYYY-MM-DD" of a date picked in the calendar (its local calendar day). */
function toIsoDate(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function ExamDatePicker({ examDate }: { examDate: string | null }): React.JSX.Element {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const selected = examDate ? new Date(`${examDate}T00:00:00`) : undefined;

  function save(value: string | null): void {
    startTransition(async () => {
      const result = await setExamDateAction({ examDate: value });
      if (!result.success) {
        toast.error(t(`errors.${result.error ?? "generic"}`));
        return;
      }
      toast.success(value ? t("countdown.saved") : t("countdown.cleared"));
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className="h-11 px-4" disabled={pending}>
            <CalendarIcon aria-hidden="true" />
            {examDate ? t("countdown.changeDate") : t("countdown.setDate")}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start" aria-label={t("countdown.pickLabel")}>
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            locale={locale === "uz" ? uz : locale === "ru" ? ru : enUS}
            onSelect={(date) => {
              if (date) save(toIsoDate(date));
            }}
          />
        </PopoverContent>
      </Popover>
      {examDate ? (
        <Button type="button" variant="ghost" className="h-11 px-4" disabled={pending} onClick={() => save(null)}>
          {t("countdown.clear")}
        </Button>
      ) : null}
    </div>
  );
}
