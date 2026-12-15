import { buildImportTemplate } from "@/features/practice/service";
import { ForbiddenError, requireAdmin, UnauthorizedError } from "@/lib/auth";
import { fail } from "@/lib/result";

/** The question import template: part of question import, the admin's tool (BUG-14-b). */
export async function GET(): Promise<Response> {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof UnauthorizedError) return Response.json(fail("Unauthorized"), { status: 401 });
    if (error instanceof ForbiddenError) return Response.json(fail("Forbidden"), { status: 403 });
    throw error;
  }
  const file = await buildImportTemplate();
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="acca-questions-template.xlsx"',
    },
  });
}
