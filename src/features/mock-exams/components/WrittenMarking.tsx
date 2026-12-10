"use client";

// Client component: the owner ticks the marking-guide points their written answer earned; the server rescores.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Translation } from "@/components/Translation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { markWrittenAnswerAction } from "@/features/mock-exams/actions";
import { writtenPoints, type GuidePoint } from "@/features/mock-exams/schema";

type Props = {
  attemptId: string;
  questionId: string;
  guide: GuidePoint[];
  /** FEAT-11: translations of the points, by position. */
  guideTr?: (string | null)[];
  awarded: number[];
  marks: number;
};

export function WrittenMarking({ attemptId, questionId, guide, guideTr, awarded, marks }: Props): React.JSX.Element {
  const t = useTranslations("mockExams");
  const router = useRouter();
  const [ticked, setTicked] = useState<number[]>(awarded);
  const [pending, startTransition] = useTransition();

  function save(): void {
    startTransition(async () => {
      const result = await markWrittenAnswerAction(attemptId, { questionId, awarded: ticked });
      if (!result.success) {
        toast.error(t(`errors.${result.error ?? "generic"}`));
        return;
      }
      toast.success(t("results.marksSaved"));
      router.refresh();
    });
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-semibold">{t("results.guide")}</legend>
      {guide.map((item, index) => (
        <label key={index} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
          <Checkbox
            className="mt-0.5"
            checked={ticked.includes(index)}
            onCheckedChange={(checked) =>
              setTicked(checked === true ? [...ticked, index] : ticked.filter((i) => i !== index))
            }
          />
          <span>
            {t("results.guidePoint", { point: item.point, marks: item.marks })}
            <Translation text={guideTr?.[index]} />
          </span>
        </label>
      ))}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <Button type="button" className="h-11 px-5" disabled={pending} onClick={save}>
          {pending ? t("results.savingMarks") : t("results.saveMarks")}
        </Button>
        <span className="tabular-nums text-muted-foreground">
          {t("results.points", { points: writtenPoints(guide, ticked), marks })}
        </span>
      </div>
    </fieldset>
  );
}
