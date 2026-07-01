import { parseEmails } from "@/lib/mbox/parse";
import { fieldsMeta } from "@/lib/extract/fields";
import { sessionStore } from "@/lib/session/memory-store";
import { jsonError, jsonOk } from "@/lib/http";
import type { PreviewEmail } from "@/lib/types";

// mailparser/exceljs/Buffer require the Node.js runtime (not Edge).
export const runtime = "nodejs";

const MAX_BYTES = 100 * 1024 * 1024; // 100 MB
const PREVIEW_COUNT = 5;
const SNIPPET_LEN = 140;

/** Parse an uploaded .mbox file, cache the result, return fields + a preview. */
export async function POST(req: Request): Promise<Response> {
  try {
    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return jsonError("NO_FILE", "No file was uploaded.", 400);
    }
    if (file.size === 0) {
      return jsonError("EMPTY_FILE", "The uploaded file is empty.", 400);
    }
    if (file.size > MAX_BYTES) {
      return jsonError("FILE_TOO_LARGE", "File exceeds the 100 MB limit.", 413);
    }

    const raw = Buffer.from(await file.arrayBuffer()).toString("latin1");
    const emails = await parseEmails(raw);

    if (emails.length === 0) {
      return jsonError("NO_EMAILS", "No emails could be parsed from this file.", 422);
    }

    const sessionId = sessionStore.create(emails);

    const preview: PreviewEmail[] = emails.slice(0, PREVIEW_COUNT).map((e) => ({
      from: e.from.address || e.from.name,
      to: e.to,
      subject: e.subject,
      date: e.date,
      snippet: e.text.replace(/\s+/g, " ").trim().slice(0, SNIPPET_LEN),
    }));

    return jsonOk({
      sessionId,
      availableFields: fieldsMeta(),
      count: emails.length,
      preview,
    });
  } catch {
    return jsonError("UPLOAD_FAILED", "Failed to process the uploaded file.", 500);
  }
}
