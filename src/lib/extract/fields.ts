import type { FieldDef, NormalizedEmail } from "@/lib/types";

/** Format an ISO date string as a readable, timezone-stable "YYYY-MM-DD HH:mm:ss" (UTC). */
export function formatDateTime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().replace("T", " ").slice(0, 19);
}

/**
 * The selectable standard columns. Each entry knows how to pull its value from
 * a NormalizedEmail. Adding a column is a one-line change here.
 */
export const STANDARD_FIELDS: FieldDef[] = [
  { key: "from_name", label: "From (name)", get: (e) => e.from.name },
  { key: "from_email", label: "From (email)", get: (e) => e.from.address },
  { key: "to", label: "To", get: (e) => e.to },
  { key: "cc", label: "Cc", get: (e) => e.cc },
  { key: "bcc", label: "Bcc", get: (e) => e.bcc },
  { key: "subject", label: "Subject", get: (e) => e.subject },
  { key: "date", label: "Date", get: (e) => formatDateTime(e.date) },
  { key: "message_id", label: "Message-ID", get: (e) => e.messageId },
  { key: "in_reply_to", label: "In-Reply-To", get: (e) => e.inReplyTo },
  { key: "reply_to", label: "Reply-To", get: (e) => e.replyTo },
  { key: "gmail_labels", label: "Gmail Labels", get: (e) => e.headers["x-gmail-labels"] ?? "" },
  { key: "gmail_thread_id", label: "Gmail Thread-ID", get: (e) => e.headers["x-gm-thrid"] ?? "" },
  { key: "body_text", label: "Body (plain text)", get: (e) => e.text },
  { key: "body_html", label: "Body (HTML)", get: (e) => e.html },
  {
    key: "attachment_names",
    label: "Attachment names",
    get: (e) =>
      e.attachments
        .map((a) => a.filename)
        .filter(Boolean)
        .join(", "),
  },
  {
    key: "attachment_count",
    label: "Attachment count",
    get: (e) => String(e.attachments.length),
  },
];

const FIELD_BY_KEY = new Map(STANDARD_FIELDS.map((f) => [f.key, f]));

export function getField(key: string): FieldDef | undefined {
  return FIELD_BY_KEY.get(key);
}

/** Serializable {key,label} list for the client (the `get` fn cannot cross the wire). */
export function fieldsMeta(): Array<{ key: string; label: string }> {
  return STANDARD_FIELDS.map(({ key, label }) => ({ key, label }));
}

/** Resolve a rule `source` to the raw string it should match against. */
export function sourceValue(email: NormalizedEmail, source: string): string {
  switch (source) {
    case "subject":
      return email.subject;
    case "text":
      return email.text;
    case "html":
      return email.html;
    case "from":
      return email.from.address || email.from.name;
    case "to":
      return email.to;
    case "cc":
      return email.cc;
    default:
      return "";
  }
}
