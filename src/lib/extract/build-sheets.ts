import type { CustomRule } from "@/lib/schemas/extract";
import type { NormalizedEmail, SummaryRow } from "@/lib/types";
import type { SheetSpec } from "@/lib/excel/build";
import { getField } from "./fields";
import { applyRule } from "./rules";
import { formatDateTime } from "./fields";

/**
 * Build the "Emails" detail sheet: one row per email, one column per selected
 * standard field followed by one column per custom rule.
 */
export function buildEmailSheet(
  emails: NormalizedEmail[],
  selectedFields: string[],
  customRules: CustomRule[],
): SheetSpec {
  const fields = selectedFields.map(getField).filter((f) => f !== undefined);

  const columns = [...fields.map((f) => f.label), ...customRules.map((r) => r.columnName)];

  const rows = emails.map((email) => [
    ...fields.map((f) => f.get(email)),
    ...customRules.map((r) => applyRule(email, r)),
  ]);

  return { name: "Emails", columns, rows };
}

/** Build the "Recipient Summary" sheet from pre-computed summary rows. */
export function buildSummarySheet(summary: SummaryRow[]): SheetSpec {
  return {
    name: "Recipient Summary",
    columns: ["To email", "Count", "First date", "Last date"],
    rows: summary.map((s) => [
      s.toEmail,
      s.count,
      formatDateTime(s.firstDate),
      formatDateTime(s.lastDate),
    ]),
  };
}
