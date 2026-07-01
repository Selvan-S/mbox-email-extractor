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

/** Upload an .mbox file and get back the available fields + a preview. */
export async function uploadMbox(file: File): Promise<UploadResult> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: form });
  if (!res.ok) throw new Error(await readError(res));
  return (await res.json()) as UploadResult;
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
