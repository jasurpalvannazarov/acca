import { beforeEach, describe, expect, it, vi } from "vitest";

const { UnauthorizedError } = vi.hoisted(() => ({ UnauthorizedError: class UnauthorizedError extends Error {} }));
const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), buildImportTemplate: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireUser: mocks.requireUser, UnauthorizedError }));
vi.mock("@/features/practice/service", () => ({ buildImportTemplate: mocks.buildImportTemplate }));

import { GET } from "@/app/api/questions/import-template/route";

describe("GET /api/questions/import-template", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns the .xlsx template to the signed-in owner", async () => {
    mocks.requireUser.mockResolvedValue({ id: "u1" });
    mocks.buildImportTemplate.mockResolvedValue(Buffer.from("xlsx"));
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain("acca-questions-template.xlsx");
  });

  it("returns 401 in the envelope when signed out", async () => {
    mocks.requireUser.mockRejectedValue(new UnauthorizedError());
    const response = await GET();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ success: false, data: null, error: "Unauthorized" });
  });
});
