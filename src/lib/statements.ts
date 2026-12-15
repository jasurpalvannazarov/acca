import { parseNumberAnswer } from "@/lib/marking";

/**
 * FEAT-13: a statement (pro forma) part — e.g. "prepare the statement of profit or loss" — is answered one figure per
 * line, as in the ACCA computer-based exam. Each line earns its marks when the figure is right.
 */
export type StatementLine = { label: string; answer: number; marks: number };
export type Statement = { title: string; lines: StatementLine[] };

/** Reads the stored statements (Json) defensively; anything malformed is skipped. */
export function readStatements(raw: unknown): Statement[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const { title, lines } = item as { title?: unknown; lines?: unknown };
    if (typeof title !== "string" || !Array.isArray(lines)) return [];
    const valid = lines.flatMap((line: unknown) => {
      if (typeof line !== "object" || line === null) return [];
      const { label, answer, marks } = line as { label?: unknown; answer?: unknown; marks?: unknown };
      return typeof label === "string" && typeof answer === "number" && typeof marks === "number"
        ? [{ label, answer, marks }]
        : [];
    });
    return [{ title, lines: valid }];
  });
}

/** All lines of the statements in order (the order the typed answers are stored in). */
export const linesOf = (statements: Statement[]): StatementLine[] => statements.flatMap((s) => s.lines);

/** A typed figure matches when it equals the answer; brackets, a minus sign, commas and "$" are ignored. */
export function lineCorrect(line: StatementLine, typed: string | null | undefined): boolean {
  const given = parseNumberAnswer((typed ?? "").replace(/[()]/g, ""));
  return given !== null && Math.abs(Math.abs(given) - Math.abs(line.answer)) < 1e-9;
}

/** Points for a statement answer: the marks of the correct lines. */
export function markStatements(statements: Statement[], typed: string[]): { points: number; allCorrect: boolean } {
  const lines = linesOf(statements);
  const correct = lines.map((line, i) => lineCorrect(line, typed[i]));
  return {
    points: lines.reduce((sum, line, i) => sum + (correct[i] ? line.marks : 0), 0),
    allCorrect: lines.length > 0 && correct.every(Boolean),
  };
}

/** Translated titles and labels of a statement part ({ titles, labels }), null when malformed. */
export function readStatementTranslation(raw: unknown): { titles: string[]; labels: string[] } | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { titles, labels } = raw as { titles?: unknown; labels?: unknown };
  const strings = (v: unknown): string[] | null =>
    Array.isArray(v) && v.every((x) => typeof x === "string") ? (v as string[]) : null;
  const t = strings(titles);
  const l = strings(labels);
  return t && l ? { titles: t, labels: l } : null;
}
