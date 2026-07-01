import type { RuleMatcher } from "@/lib/schemas/extract";
import type { NormalizedEmail } from "@/lib/types";
import { sourceValue } from "./fields";

/**
 * Run one custom rule against an email and return the extracted value.
 *
 * Behaviour:
 * - Returns "" on no match or on an invalid pattern — a single bad rule should
 *   never crash an export.
 * - The chosen `captureGroup` (default 1) is emitted. If the pattern has **no**
 *   capturing groups, the whole match is returned instead, so a simple
 *   label-only pattern still produces a value rather than a silent blank.
 * - The `g` flag is stripped because `exec` is stateful with it and we only
 *   ever want the first match.
 */
export function applyRule(email: NormalizedEmail, rule: RuleMatcher): string {
  const input = sourceValue(email, rule.source);
  if (!input) return "";

  let re: RegExp;
  try {
    re = new RegExp(rule.pattern, (rule.flags ?? "").replace(/g/g, ""));
  } catch {
    return ""; // invalid regex — treat as no match
  }

  const match = re.exec(input);
  if (!match) return "";

  const group = rule.captureGroup ?? 1;
  if (match[group] !== undefined) return match[group];

  // Pattern has no capturing groups → fall back to the whole match.
  const hasCaptureGroups = match.length > 1;
  if (!hasCaptureGroups) return match[0];

  return "";
}

export interface RuleTestResult {
  /** Number of emails tested. */
  total: number;
  /** How many produced a non-empty value. */
  matched: number;
  /** A few distinct example values, for UI feedback. */
  samples: string[];
}

/** Run a rule across many emails and summarise what it captures. */
export function testRuleAgainst(
  emails: NormalizedEmail[],
  rule: RuleMatcher,
  sampleLimit = 3,
): RuleTestResult {
  let matched = 0;
  const samples: string[] = [];
  const seen = new Set<string>();

  for (const email of emails) {
    const value = applyRule(email, rule);
    if (value === "") continue;
    matched += 1;
    if (samples.length < sampleLimit && !seen.has(value)) {
      seen.add(value);
      samples.push(value);
    }
  }

  return { total: emails.length, matched, samples };
}
