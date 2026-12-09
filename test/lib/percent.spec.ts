import { describe, expect, it } from "vitest";
import { isPassed, percentOf } from "@/lib/percent";

describe("percent helpers", () => {
  it("rounds to a whole percentage and treats an empty total as 0", () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(2, 3)).toBe(67);
    expect(percentOf(0, 0)).toBe(0);
  });

  it("passes on the exact ratio, not the rounded one", () => {
    expect(isPassed(99, 200, 50)).toBe(false);
    expect(isPassed(100, 200, 50)).toBe(true);
    expect(isPassed(0, 0, 50)).toBe(false);
  });
});
