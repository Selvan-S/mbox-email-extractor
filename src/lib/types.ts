/**
 * Domain types for the email extractor.
 *
 * `NormalizedEmail` is the framework-agnostic shape every parsed message is
 * reduced to. It is plain/serializable so it can be cached in the session
 * store and consumed by the field getters, rule engine and Excel builder
 * without any dependency on `mailparser` internals.
 */

export interface EmailAddress {
  /** Display name, e.g. "Jane Doe" (may be empty). */
  name: string;
  /** Bare address, e.g. "jane@example.com" (may be empty). */
  address: string;
}

export interface EmailAttachment {
  filename: string;
}

export interface NormalizedEmail {
  from: EmailAddress;
  /** Recipient addresses, individually, for grouping/aggregation. */
  toAddresses: string[];
  /** Comma-joined recipient text, for display columns. */
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  /** ISO 8601 string, or null when the message had no parseable Date. */
  date: string | null;
  messageId: string;
  inReplyTo: string;
  replyTo: string;
  /** Plain-text body. */
  text: string;
  /** HTML body (empty string when none). */
  html: string;
  attachments: EmailAttachment[];
  /** Lower-cased header name → value (e.g. "x-gmail-labels"). */
  headers: Record<string, string>;
}

/** A lightweight preview row returned after upload so the user can craft rules. */
export interface PreviewEmail {
  from: string;
  to: string;
  subject: string;
  date: string | null;
  snippet: string;
}

/** One row of the Phase 2 "Recipient Summary" sheet. */
export interface SummaryRow {
  toEmail: string;
  count: number;
  firstDate: string | null;
  lastDate: string | null;
}

/** Describes one selectable standard column. */
export interface FieldDef {
  key: string;
  label: string;
  get: (email: NormalizedEmail) => string;
}
