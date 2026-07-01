"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UploadDropzone } from "./UploadDropzone";
import { HowToUse } from "./HowToUse";
import { ColumnPicker } from "./ColumnPicker";
import { CustomRules, type RuleDraft } from "./CustomRules";
import {
  downloadBlob,
  generateExcel,
  uploadMbox,
  type UploadPhase,
  type UploadResult,
} from "@/lib/api";
import { formatDateTime } from "@/lib/extract/fields";
import { cn } from "@/lib/utils";

const DEFAULT_FIELDS = ["from_email", "to", "subject", "date", "body_text"];

export function ExtractorFlow() {
  const [result, setResult] = useState<UploadResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ phase: UploadPhase; percent: number } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rules, setRules] = useState<RuleDraft[]>([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [includeSummary, setIncludeSummary] = useState(false);

  const validRules = useMemo(
    () => rules.filter((r) => r.columnName.trim() !== "" && r.pattern.trim() !== ""),
    [rules],
  );
  const selectedFieldKeys = useMemo(
    () =>
      result ? result.availableFields.filter((f) => selected.has(f.key)).map((f) => f.key) : [],
    [result, selected],
  );
  const canGenerate = selectedFieldKeys.length > 0 || validRules.length > 0;

  async function handleUpload(file: File) {
    setError(null);
    setUploading(true);
    setProgress({ phase: "uploading", percent: 0 });
    try {
      const data = await uploadMbox(file, (phase, percent) => setProgress({ phase, percent }));
      setResult(data);
      setFileName(file.name);
      const available = new Set(data.availableFields.map((f) => f.key));
      setSelected(new Set(DEFAULT_FIELDS.filter((k) => available.has(k))));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
      setProgress(null);
    }
  }

  async function handleGenerate() {
    if (!result) return;
    setError(null);
    setGenerating(true);
    try {
      const blob = await generateExcel({
        sessionId: result.sessionId,
        selectedFields: selectedFieldKeys,
        customRules: validRules.map((r) => ({
          columnName: r.columnName,
          source: r.source,
          pattern: r.pattern,
          flags: r.flags,
          captureGroup: r.captureGroup,
        })),
        dateFrom,
        dateTo,
        includeSummary,
      });
      downloadBlob(blob, "emails.xlsx");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate Excel.");
    } finally {
      setGenerating(false);
    }
  }

  function reset() {
    setResult(null);
    setFileName("");
    setError(null);
    setSelected(new Set());
    setRules([]);
    setDateFrom("");
    setDateTo("");
    setIncludeSummary(false);
  }

  function toggleField(key: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  if (!result) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Upload your .mbox file</CardTitle>
            <CardDescription>
              Export a label from Gmail via Google Takeout, then drop the .mbox here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {uploading && progress ? (
              <UploadProgress phase={progress.phase} percent={progress.percent} />
            ) : (
              <UploadDropzone onFile={handleUpload} disabled={uploading} />
            )}
            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
            <p className="mt-3 text-xs text-muted-foreground">
              🔒 Your file is parsed in memory for this session and cleared automatically after 30
              minutes — it is never written to a database or shared.
            </p>
          </CardContent>
        </Card>

        <HowToUse />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              {fileName}
              <Badge variant="secondary">{result.count} emails</Badge>
            </CardTitle>
            <CardDescription>
              Preview of the first {result.preview.length} messages.
            </CardDescription>
          </div>
          <Button variant="outline" onClick={reset}>
            Start over
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>From</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Snippet</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.preview.map((p, i) => (
                  <TableRow key={i}>
                    <TableCell className="max-w-[180px] truncate">{p.from}</TableCell>
                    <TableCell className="max-w-[220px] truncate">{p.subject}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateTime(p.date)}</TableCell>
                    <TableCell className="max-w-[320px] truncate text-muted-foreground">
                      {p.snippet}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Columns</CardTitle>
          <CardDescription>Pick the standard email fields to include.</CardDescription>
        </CardHeader>
        <CardContent>
          <ColumnPicker
            fields={result.availableFields}
            selected={selected}
            onToggle={toggleField}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Custom rules</CardTitle>
          <CardDescription>
            Extract values from each email with a regex (e.g. an order ID from the body).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CustomRules sessionId={result.sessionId} rules={rules} onChange={setRules} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Date filter & recipient report</CardTitle>
          <CardDescription>
            Optionally limit to a date range and add a “Recipient Summary” sheet (To · Count ·
            first/last date).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="date-from" className="text-xs text-muted-foreground">
                From date
              </Label>
              <Input
                id="date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-44"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="date-to" className="text-xs text-muted-foreground">
                To date
              </Label>
              <Input
                id="date-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-44"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="include-summary"
              checked={includeSummary}
              onCheckedChange={(c) => setIncludeSummary(c === true)}
            />
            <Label htmlFor="include-summary" className="cursor-pointer text-sm font-normal">
              Add “Recipient Summary” sheet (group by To email, count repeats)
            </Label>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-4">
        <Button onClick={handleGenerate} disabled={!canGenerate || generating}>
          {generating && <Spinner />}
          {generating ? "Generating…" : "Generate Excel"}
        </Button>
        {!canGenerate && (
          <span className="text-sm text-muted-foreground">Select at least one column or rule.</span>
        )}
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
    </div>
  );
}

/** Small inline spinner using border animation (no icon dependency). */
function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        "inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className,
      )}
    />
  );
}

/** Determinate upload bar that flips to an indeterminate parsing state. */
function UploadProgress({ phase, percent }: { phase: UploadPhase; percent: number }) {
  const isUploading = phase === "uploading";
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Spinner />
        {isUploading ? `Uploading… ${percent}%` : "Parsing emails…"}
      </div>
      <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full bg-primary transition-all duration-200",
            !isUploading && "animate-pulse",
          )}
          style={{ width: isUploading ? `${percent}%` : "100%" }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {isUploading
          ? "Sending your file to the server…"
          : "Reading and decoding messages — this can take a moment for large files."}
      </p>
    </div>
  );
}
