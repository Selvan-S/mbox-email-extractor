import { ExtractRequestSchema } from "@/lib/schemas/extract";
import { sessionStore } from "@/lib/session/memory-store";
import { filterByDateRange } from "@/lib/extract/filter";
import { recipientSummary } from "@/lib/extract/aggregate";
import { buildEmailSheet, buildSummarySheet } from "@/lib/extract/build-sheets";
import { buildWorkbook, type SheetSpec } from "@/lib/excel/build";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";

/** Build and stream an .xlsx from a cached session and the user's selections. */
export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("BAD_JSON", "Request body must be valid JSON.", 400);
  }

  const parsed = ExtractRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("INVALID_REQUEST", parsed.error.issues[0]?.message ?? "Invalid request.", 400);
  }
  const { sessionId, selectedFields, customRules, dateFrom, dateTo, includeSummary } = parsed.data;

  if (selectedFields.length === 0 && customRules.length === 0) {
    return jsonError("NO_COLUMNS", "Select at least one column or custom rule.", 400);
  }

  const emails = sessionStore.get(sessionId);
  if (!emails) {
    return jsonError("SESSION_EXPIRED", "Session not found or expired. Please re-upload.", 410);
  }

  try {
    const filtered = filterByDateRange(emails, dateFrom, dateTo);

    const sheets: SheetSpec[] = [buildEmailSheet(filtered, selectedFields, customRules)];
    if (includeSummary) {
      sheets.push(buildSummarySheet(recipientSummary(filtered)));
    }

    const workbook = await buildWorkbook(sheets);

    return new Response(new Uint8Array(workbook), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="emails.xlsx"',
        "Content-Length": String(workbook.length),
      },
    });
  } catch {
    return jsonError("EXPORT_FAILED", "Failed to generate the Excel file.", 500);
  }
}
