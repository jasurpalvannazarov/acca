/** Question types the marking understands (mirrors the Prisma enum, so client code can import it). */
export type MarkableType = "SINGLE" | "MULTIPLE" | "NUMBER" | "TRUE_FALSE" | "WRITTEN" | "PROFORMA";

export type MarkableQuestion = {
  type: MarkableType;
  correctOptionIds: string[];
  /** The stored numeric answer as a string (Prisma Decimal), NUMBER questions only. */
  numberAnswer: string | null;
};

export type GivenAnswer = { optionIds: string[]; number: string | null };

const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/;

/** Reads a typed number: spaces, thousands commas and `$` are ignored; returns null if it is not a number. */
export function parseNumberAnswer(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const cleaned = raw.replace(/[\s,$]/g, "").replace(/−/g, "-");
  return NUMBER_PATTERN.test(cleaned) ? Number(cleaned) : null;
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  const left = new Set(a);
  const right = new Set(b);
  return left.size === right.size && [...left].every((id) => right.has(id));
}

/**
 * All-or-nothing marking, as in the ACCA computer-based exam (backend.md integrity rules).
 * WRITTEN answers are never auto-marked: they are self-marked against the marking guide.
 */
export function markAnswer(question: MarkableQuestion, answer: GivenAnswer): boolean {
  switch (question.type) {
    case "NUMBER": {
      const given = parseNumberAnswer(answer.number);
      const expected = parseNumberAnswer(question.numberAnswer);
      return given !== null && expected !== null && Math.abs(given - expected) < 1e-9;
    }
    case "SINGLE":
    case "TRUE_FALSE":
      return answer.optionIds.length === 1 && sameSet(answer.optionIds, question.correctOptionIds);
    case "MULTIPLE":
      return answer.optionIds.length > 0 && sameSet(answer.optionIds, question.correctOptionIds);
    case "WRITTEN":
    case "PROFORMA":
      // Written parts are self-marked; statement parts are marked per line (src/lib/statements.ts).
      return false;
  }
}
