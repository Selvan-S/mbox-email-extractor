import type { NormalizedEmail, SummaryRow } from "@/lib/types";

/**
 * Group emails by recipient ("To") address and count how many times each
 * recipient appears, tracking the first and last date seen. An email addressed
 * to multiple recipients contributes to each recipient's count.
 *
 * Rows are sorted by count (desc), then address (asc) for stable output.
 */
export function recipientSummary(emails: NormalizedEmail[]): SummaryRow[] {
  const byRecipient = new Map<string, SummaryRow>();

  for (const email of emails) {
    for (const address of email.toAddresses) {
      const existing = byRecipient.get(address);
      if (!existing) {
        byRecipient.set(address, {
          toEmail: address,
          count: 1,
          firstDate: email.date,
          lastDate: email.date,
        });
        continue;
      }
      existing.count += 1;
      existing.firstDate = earlier(existing.firstDate, email.date);
      existing.lastDate = later(existing.lastDate, email.date);
    }
  }

  return [...byRecipient.values()].sort(
    (a, b) => b.count - a.count || a.toEmail.localeCompare(b.toEmail),
  );
}

function earlier(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(a) <= Date.parse(b) ? a : b;
}

function later(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(a) >= Date.parse(b) ? a : b;
}
