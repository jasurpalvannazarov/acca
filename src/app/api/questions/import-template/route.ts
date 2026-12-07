import { buildImportTemplate } from "@/features/practice/service";
import { requireUser, UnauthorizedError } from "@/lib/auth";
import { fail } from "@/lib/result";

export async function GET(): Promise<Response> {
  try {
    await requireUser();
  } catch (error) {
    if (error instanceof UnauthorizedError) return Response.json(fail("Unauthorized"), { status: 401 });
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
