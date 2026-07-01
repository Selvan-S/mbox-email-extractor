import type { CustomRule, ExtractRequest, RuleMatcher } from "@/lib/schemas/extract";
import type { PreviewEmail } from "@/lib/types";

/** Shape returned by POST /api/upload. */
export interface UploadResult {
  sessionId: string;
  availableFields: Array<{ key: string; label: string }>;
  count: number;
  preview: PreviewEmail[];
}

interface ApiErrorBody {
  error: { code: string; message: string };
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as ApiErrorBody;
    return body.error?.message ?? `Request failed (${res.status}).`;
  } catch {
    return `Request failed (${res.status}).`;
  }
}

/** Upload progress phases: sending bytes, then waiting for the server to parse. */
export type UploadPhase = "uploading" | "parsing";

/**
 * Upload an .mbox file and get back the available fields + a preview.
 *
 * Uses XMLHttpRequest (not fetch) so we can report real upload progress. Once
 * the request body is fully sent, the phase flips to "parsing" while the server
 * decodes the emails.
 */
export function uploadMbox(
  file: File,
  onProgress?: (phase: UploadPhase, percent: number) => void,
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        onProgress?.("uploading", Math.round((e.loaded / e.total) * 100));
      }
    };
    // Body fully sent → server is now parsing.
    xhr.upload.onload = () => onProgress?.("parsing", 100);

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as UploadResult);
        } catch {
          reject(new Error("Received an invalid response from the server."));
        }
        return;
      }
      let message = `Request failed (${xhr.status}).`;
      try {
        message = (JSON.parse(xhr.responseText) as ApiErrorBody).error?.message ?? message;
      } catch {
        /* keep default */
      }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(form);
  });
}

export interface GenerateOptions {
  sessionId: string;
  selectedFields: string[];
  customRules: CustomRule[];
  dateFrom?: string;
  dateTo?: string;
  includeSummary: boolean;
}

/** Request the .xlsx and return it as a Blob ready to download. */
export async function generateExcel(options: GenerateOptions): Promise<Blob> {
  const payload: ExtractRequest = {
    sessionId: options.sessionId,
    selectedFields: options.selectedFields,
    customRules: options.customRules,
    dateFrom: options.dateFrom || undefined,
    dateTo: options.dateTo || undefined,
    includeSummary: options.includeSummary,
  };
  const res = await fetch("/api/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.blob();
}

export interface RuleTestResult {
  total: number;
  matched: number;
  samples: string[];
}

/** Test a single rule against the cached emails; returns match count + samples. */
export async function testRule(sessionId: string, rule: RuleMatcher): Promise<RuleTestResult> {
  const res = await fetch("/api/test-rule", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, rule }),
  });
  if (!res.ok) throw new Error(await readError(res));
  return (await res.json()) as RuleTestResult;
}

/** Trigger a browser download for a Blob. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
