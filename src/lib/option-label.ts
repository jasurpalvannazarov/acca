import type { MarkableType } from "@/lib/marking";

/**
 * True/false options are stored as "True" / "False" and shown in the interface language;
 * every other option text is shown as written. Shared by practice and mock exams.
 */
export function optionLabel(type: MarkableType, text: string, labels: { true: string; false: string }): string {
  if (type !== "TRUE_FALSE") return text;
  if (text === "True") return labels.true;
  if (text === "False") return labels.false;
  return text;
}
