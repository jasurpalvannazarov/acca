import { describe, expect, it } from "vitest";
import { fail, ok } from "@/lib/result";

describe("result envelope", () => {
  it("wraps data on success", () => {
    expect(ok({ id: 1 })).toEqual({ success: true, data: { id: 1 }, error: null });
  });

  it("wraps a message on failure", () => {
    expect(fail("Nope")).toEqual({ success: false, data: null, error: "Nope" });
  });
});
