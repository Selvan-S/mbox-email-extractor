import { simpleParser, type AddressObject } from "mailparser";
import type { EmailAddress, NormalizedEmail } from "@/lib/types";
import { splitMbox } from "./split";

/** Join the human-readable text of one or more address headers (To/Cc/Bcc). */
function addressText(addr?: AddressObject | AddressObject[]): string {
  if (!addr) return "";
  const list = Array.isArray(addr) ? addr : [addr];
  return list
    .map((a) => a.text)
    .filter(Boolean)
    .join(", ");
}

/** Extract the bare addresses (e.g. for grouping recipients) from a header. */
function addressList(addr?: AddressObject | AddressObject[]): string[] {
  if (!addr) return [];
  const list = Array.isArray(addr) ? addr : [addr];
  return list
    .flatMap((a) => a.value)
    .map((v) => (v.address ?? "").toLowerCase())
    .filter(Boolean);
}

/** First name/address pair from a header (used for the From column). */
function firstAddress(addr?: AddressObject | AddressObject[]): EmailAddress {
  const list = addr ? (Array.isArray(addr) ? addr : [addr]) : [];
  const value = list[0]?.value?.[0];
  return { name: value?.name ?? "", address: value?.address ?? "" };
}

/** Build a lower-cased header map from the raw header lines. */
function headerMap(headerLines: ReadonlyArray<{ line: string }>): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const { line } of headerLines) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    if (key in headers) continue; // keep the first occurrence
    headers[key] = line.slice(idx + 1).trim();
  }
  return headers;
}

/** Parse a single raw RFC-822 message into a NormalizedEmail (null if unparseable). */
async function parseOne(raw: string): Promise<NormalizedEmail | null> {
  try {
    // The mbox is decoded as latin1 (1 byte = 1 char) so message boundaries
    // survive splitting; re-encode here to a Buffer so mailparser sees the
    // exact original bytes and can decode MIME charsets correctly.
    const mail = await simpleParser(Buffer.from(raw, "latin1"));
    return {
      from: firstAddress(mail.from),
      toAddresses: addressList(mail.to),
      to: addressText(mail.to),
      cc: addressText(mail.cc),
      bcc: addressText(mail.bcc),
      subject: mail.subject ?? "",
      date: mail.date ? mail.date.toISOString() : null,
      messageId: mail.messageId ?? "",
      inReplyTo: mail.inReplyTo ?? "",
      replyTo: addressText(mail.replyTo),
      text: mail.text ?? "",
      html: mail.html === false ? "" : (mail.html ?? ""),
      attachments: mail.attachments.map((a) => ({ filename: a.filename ?? "" })),
      headers: headerMap(mail.headerLines),
    };
  } catch {
    return null;
  }
}

/**
 * Parse a full `.mbox` payload into normalized emails. Messages are parsed
 * sequentially to keep peak memory bounded on larger files; unparseable
 * messages are skipped rather than failing the whole import.
 */
export async function parseEmails(raw: string): Promise<NormalizedEmail[]> {
  const chunks = splitMbox(raw);
  const emails: NormalizedEmail[] = [];
  for (const chunk of chunks) {
    const email = await parseOne(chunk);
    if (email) emails.push(email);
  }
  return emails;
}
