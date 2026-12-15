import { parseNumberAnswer, type MarkableType } from "@/lib/marking";
import { type Bilingual, pairNotes } from "@/lib/content-locale";

/** A typical wrong number answer and what it means (FEAT-10). */
export type CommonMistake = { answer: number; note: string };

/** Reads the stored `commonMistakes` Json defensively; anything malformed is skipped. */
export function readCommonMistakes(raw: unknown): CommonMistake[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const { answer, note } = item as { answer?: unknown; note?: unknown };
    return typeof answer === "number" && typeof note === "string" && note.trim() ? [{ answer, note }] : [];
  });
}

type ExplainableQuestion = {
  type: MarkableType;
  options: { id: string; isCorrect: boolean; note: string | null }[];
  commonMistakes: CommonMistake[];
};

/**
 * Why a wrong answer is wrong: the notes of the wrong options the owner chose, or the note of a known typical wrong
 * number. Shared by practice feedback and exam results; empty when the answer is right or no note exists.
 */
export function mistakeNotes(
  question: ExplainableQuestion,
  given: { optionIds: string[]; number: string | null },
): string[] {
  if (question.type === "NUMBER") {
    const value = parseNumberAnswer(given.number);
    if (value === null) return [];
    return question.commonMistakes.filter((m) => Math.abs(m.answer - value) < 1e-9).map((m) => m.note);
  }
  return question.options.flatMap((o) => (given.optionIds.includes(o.id) && !o.isCorrect && o.note ? [o.note] : []));
}

type TranslatableQuestion = {
  type: MarkableType;
  commonMistakes: unknown;
  translations: { commonMistakes: unknown }[];
  options: { id: string; isCorrect: boolean; note: string | null; translations: { note: string | null }[] }[];
};

/**
 * FEAT-11: the mistake notes in English, each with its translation in the interface language (the question's
 * translation rows of that locale; none in English). A note without a translation falls back to English, so both
 * lists pick the same notes and pair by position.
 */
export function bilingualMistakes(
  q: TranslatableQuestion,
  given: { optionIds: string[]; number: string | null },
): Bilingual[] {
  if (q.type === "WRITTEN" || q.type === "PROFORMA") return [];
  const type = q.type;
  const english = mistakeNotes(
    { type, options: q.options, commonMistakes: readCommonMistakes(q.commonMistakes) },
    given,
  );
  const t = q.translations[0];
  if (!t) return pairNotes(english, null);
  const options = q.options.map((o) => ({ ...o, note: o.note ? (o.translations[0]?.note ?? o.note) : null }));
  const translatedMistakes = readCommonMistakes(t.commonMistakes);
  const commonMistakes = translatedMistakes.length > 0 ? translatedMistakes : readCommonMistakes(q.commonMistakes);
  const translated = mistakeNotes({ type, options, commonMistakes }, given);
  return pairNotes(english, translated.length === english.length ? translated : null);
}
