import { describe, expect, it } from "vitest";
import { optionLabel } from "@/lib/option-label";

const labels = { true: "To‘g‘ri", false: "Noto‘g‘ri" };

describe("optionLabel", () => {
  it("translates the stored True / False options of a true/false question", () => {
    expect(optionLabel("TRUE_FALSE", "True", labels)).toBe("To‘g‘ri");
    expect(optionLabel("TRUE_FALSE", "False", labels)).toBe("Noto‘g‘ri");
  });

  it("leaves every other option text as written", () => {
    expect(optionLabel("SINGLE", "True", labels)).toBe("True");
    expect(optionLabel("TRUE_FALSE", "Maybe", labels)).toBe("Maybe");
  });
});
