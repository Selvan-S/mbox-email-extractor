import type { NormalizedEmail } from "@/lib/types";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Filter emails to an inclusive date range. `from`/`to` are date strings
 * (e.g. "2024-01-31"); `to` is treated as the whole of that day. When a bound
 * is active, emails without a parseable date are excluded. Returns all emails
 * when neither bound is provided.
 */
export function filterByDateRange(
  emails: NormalizedEmail[],
  from?: string,
  to?: string,
): NormalizedEmail[] {
  const fromTime = from ? Date.parse(from) : Number.NEGATIVE_INFINITY;
  // make `to` inclusive of its whole day
  const toTime = to ? Date.parse(to) + DAY_MS : Number.POSITIVE_INFINITY;

  const hasBound = Number.isFinite(fromTime) || Number.isFinite(toTime);
  if (!hasBound) return emails;

  return emails.filter((email) => {
    if (!email.date) return false; // undated message can't satisfy a date filter
    const t = Date.parse(email.date);
    if (Number.isNaN(t)) return false;
    return t >= fromTime && t < toTime;
  });
}
