import { beforeEach, describe, expect, it, vi } from "vitest";

const { UnauthorizedError, ForbiddenError } = vi.hoisted(() => ({
  UnauthorizedError: class UnauthorizedError extends Error {},
  ForbiddenError: class ForbiddenError extends Error {},
}));
const mocks = vi.hoisted(() => ({ requireAdmin: vi.fn(), buildImportTemplate: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireAdmin: mocks.requireAdmin, UnauthorizedError, ForbiddenError }));
vi.mock("@/features/practice/service", () => ({ buildImportTemplate: mocks.buildImportTemplate }));

import { GET } from "@/app/api/questions/import-template/route";

describe("GET /api/questions/import-template", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns the .xlsx template to the admin", async () => {
    mocks.requireAdmin.mockResolvedValue({ id: "u1" });
    mocks.buildImportTemplate.mockResolvedValue(Buffer.from("xlsx"));
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain("acca-questions-template.xlsx");
  });

  it("returns 401 in the envelope when signed out", async () => {
    mocks.requireAdmin.mockRejectedValue(new UnauthorizedError());
    const response = await GET();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ success: false, data: null, error: "Unauthorized" });
  });

  it("refuses a student with 403: question import is the admin's tool (BUG-14-b)", async () => {
    mocks.requireAdmin.mockRejectedValue(new ForbiddenError());
    const response = await GET();
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ success: false, data: null, error: "Forbidden" });
    expect(mocks.buildImportTemplate).not.toHaveBeenCalled();
  });
});
