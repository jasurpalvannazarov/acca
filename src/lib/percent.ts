/** Whole-number percentage; 0 when there is nothing to count. Shared by courses, mock exams and the dashboard. */
export function percentOf(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

/** Pass = score ÷ total ≥ passPercent, on the exact ratio (never the rounded percentage). */
export function isPassed(score: number, total: number, passPercent: number): boolean {
  return total > 0 && score * 100 >= passPercent * total;
}
