import { TestRuleRequestSchema } from "@/lib/schemas/extract";
import { sessionStore } from "@/lib/session/memory-store";
import { testRuleAgainst } from "@/lib/extract/rules";
import { jsonError, jsonOk } from "@/lib/http";

export const runtime = "nodejs";

/** Run a single custom rule against the cached emails and report what it captures. */
export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("BAD_JSON", "Request body must be valid JSON.", 400);
  }

  const parsed = TestRuleRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("INVALID_REQUEST", parsed.error.issues[0]?.message ?? "Invalid request.", 400);
  }
  const { sessionId, rule } = parsed.data;

  // Surface an invalid regex with a clear message rather than silently 0-matching.
  try {
    new RegExp(rule.pattern, (rule.flags ?? "").replace(/g/g, ""));
  } catch {
    return jsonError("INVALID_REGEX", "Invalid regular expression.", 400);
  }

  const emails = sessionStore.get(sessionId);
  if (!emails) {
    return jsonError("SESSION_EXPIRED", "Session not found or expired. Please re-upload.", 410);
  }

  return jsonOk(testRuleAgainst(emails, rule));
}
