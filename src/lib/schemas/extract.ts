import { z } from "zod";

/**
 * Request/response contracts shared by the client and the API route handlers.
 * Defined once here; TypeScript types are inferred with `z.infer` so the two
 * sides can never drift apart.
 */

/** Email fields a custom rule may run its regex against. */
export const RULE_SOURCES = ["subject", "text", "html", "from", "to", "cc"] as const;
export type RuleSource = (typeof RULE_SOURCES)[number];

/** The matching half of a rule (everything except the output column name). */
export const RuleMatchSchema = z.object({
  source: z.enum(RULE_SOURCES),
  /** Regex pattern. Capped in length as a basic ReDoS safeguard. */
  pattern: z.string().min(1).max(500),
  /** Optional regex flags (subset of JS flags). */
  flags: z
    .string()
    .max(8)
    .regex(/^[gimsuy]*$/, "Invalid regex flags")
    .optional(),
  /** Which capture group to emit (0 = whole match). Defaults to 1. */
  captureGroup: z.number().int().min(0).max(20).optional(),
});
export type RuleMatcher = z.infer<typeof RuleMatchSchema>;

export const CustomRuleSchema = RuleMatchSchema.extend({
  /** Header label for the generated column. */
  columnName: z.string().trim().min(1).max(100),
});
export type CustomRule = z.infer<typeof CustomRuleSchema>;

/** Request body for the live rule tester. */
export const TestRuleRequestSchema = z.object({
  sessionId: z.string().min(1),
  rule: RuleMatchSchema,
});
export type TestRuleRequest = z.infer<typeof TestRuleRequestSchema>;

export const ExtractRequestSchema = z.object({
  sessionId: z.string().min(1),
  /** Keys from STANDARD_FIELDS, in the order the columns should appear. */
  selectedFields: z.array(z.string().min(1)).max(100),
  customRules: z.array(CustomRuleSchema).max(50).default([]),
  // --- Phase 2 additions (optional; ignored by the core extractor) ---
  /** Inclusive lower bound (ISO date) for the date filter. */
  dateFrom: z.string().optional(),
  /** Inclusive upper bound (ISO date) for the date filter. */
  dateTo: z.string().optional(),
  /** When true, append the "Recipient Summary" sheet. */
  includeSummary: z.boolean().default(false),
});
export type ExtractRequest = z.infer<typeof ExtractRequestSchema>;
