"use client";

import { useEffect, useState } from "react";
import type { CustomRule, RuleSource } from "@/lib/schemas/extract";
import { testRule, type RuleTestResult } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** A custom rule with a client-only id for stable React keys. */
export type RuleDraft = CustomRule & { id: string };

const SOURCE_OPTIONS: Array<{ value: RuleSource; label: string }> = [
  { value: "text", label: "Body (text)" },
  { value: "html", label: "Body (HTML)" },
  { value: "subject", label: "Subject" },
  { value: "from", label: "From" },
  { value: "to", label: "To" },
  { value: "cc", label: "Cc" },
];

export function newRuleDraft(): RuleDraft {
  return { id: crypto.randomUUID(), columnName: "", source: "text", pattern: "", captureGroup: 1 };
}

interface CustomRulesProps {
  sessionId: string;
  rules: RuleDraft[];
  onChange: (rules: RuleDraft[]) => void;
}

/** Editor for custom regex extraction rules (e.g. pull an order ID from the body). */
export function CustomRules({ sessionId, rules, onChange }: CustomRulesProps) {
  function update(id: string, patch: Partial<RuleDraft>) {
    onChange(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }
  function remove(id: string) {
    onChange(rules.filter((r) => r.id !== id));
  }

  return (
    <div className="space-y-3">
      {rules.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No custom rules. Add one to extract a value from each email with a regular expression.
        </p>
      )}

      {rules.map((rule) => (
        <RuleRow
          key={rule.id}
          rule={rule}
          sessionId={sessionId}
          onPatch={(patch) => update(rule.id, patch)}
          onRemove={() => remove(rule.id)}
        />
      ))}

      <div className="flex items-center justify-between gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange([...rules, newRuleDraft()])}
        >
          + Add custom rule
        </Button>
        {rules.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Wrap the part you want in <code className="rounded bg-muted px-1">( )</code>. Group
            picks which group to output (0 = whole match).
          </p>
        )}
      </div>
    </div>
  );
}

interface RuleRowProps {
  rule: RuleDraft;
  sessionId: string;
  onPatch: (patch: Partial<RuleDraft>) => void;
  onRemove: () => void;
}

type TestState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; result: RuleTestResult }
  | { status: "error"; message: string };

function RuleRow({ rule, sessionId, onPatch, onRemove }: RuleRowProps) {
  const [test, setTest] = useState<TestState>({ status: "idle" });

  const hasPattern = rule.pattern.trim() !== "";

  // Live-test the rule against the uploaded emails, debounced on edits.
  useEffect(() => {
    if (!hasPattern) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setTest({ status: "loading" });
      try {
        const result = await testRule(sessionId, {
          source: rule.source,
          pattern: rule.pattern,
          flags: rule.flags,
          captureGroup: rule.captureGroup,
        });
        if (!cancelled) setTest({ status: "done", result });
      } catch (e) {
        if (!cancelled) {
          setTest({ status: "error", message: e instanceof Error ? e.message : "Test failed." });
        }
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasPattern, sessionId, rule.source, rule.pattern, rule.flags, rule.captureGroup]);

  return (
    <div className="space-y-2 rounded-md border border-input p-3">
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_140px_1.5fr_90px_auto]">
        <Field label="Column name">
          <Input
            value={rule.columnName}
            placeholder="e.g. Order #"
            onChange={(e) => onPatch({ columnName: e.target.value })}
          />
        </Field>

        <Field label="Source">
          <select
            value={rule.source}
            onChange={(e) => onPatch({ source: e.target.value as RuleSource })}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {SOURCE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Regex pattern">
          <Input
            value={rule.pattern}
            placeholder="ID[:：]\s*([A-Za-z0-9]+)"
            spellCheck={false}
            onChange={(e) => onPatch({ pattern: e.target.value })}
          />
        </Field>

        <Field label="Group">
          <Input
            type="number"
            min={0}
            max={20}
            value={rule.captureGroup ?? 1}
            onChange={(e) => onPatch({ captureGroup: Number(e.target.value) })}
          />
        </Field>

        <Button type="button" variant="ghost" onClick={onRemove}>
          Remove
        </Button>
      </div>

      {hasPattern && <RuleTestStatus test={test} />}
    </div>
  );
}

function RuleTestStatus({ test }: { test: TestState }) {
  if (test.status === "idle") return null;
  if (test.status === "loading") {
    return <p className="text-xs text-muted-foreground">Testing…</p>;
  }
  if (test.status === "error") {
    return <p className="text-xs text-destructive">{test.message}</p>;
  }

  const { matched, total, samples } = test.result;
  if (matched === 0) {
    return (
      <p className="text-xs text-amber-600">
        No matches in {total} {total === 1 ? "email" : "emails"}. Check the pattern and that it has
        a <code className="rounded bg-muted px-1">( )</code> group.
      </p>
    );
  }
  return (
    <p className="text-xs text-emerald-600">
      ✓ Matched {matched} of {total} · e.g.{" "}
      <span className="font-medium">{samples.map((s) => `"${s}"`).join(", ")}</span>
    </p>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
