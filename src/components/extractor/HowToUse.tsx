import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const STEPS = [
  {
    title: "Export from Gmail",
    body: "Go to Google Takeout, choose Mail, and download the .mbox file for the label you want.",
  },
  {
    title: "Upload the .mbox",
    body: "Drag it in or click to browse. Everything is processed on the server for this session only — nothing is stored permanently.",
  },
  {
    title: "Pick your columns",
    body: "Tick the standard fields (From, To, Subject, Date, Body, …) you want as spreadsheet columns.",
  },
  {
    title: "Add custom rules (optional)",
    body: "Use a regex to pull a value out of each email — e.g. an order ID or password. The live tester shows what it captures.",
  },
  {
    title: "Filter & report (optional)",
    body: "Limit to a date range, and/or add a Recipient Summary sheet that counts how many emails went to each address.",
  },
  {
    title: "Generate Excel",
    body: "Download an .xlsx: Sheet 1 is your selected columns, Sheet 2 (if enabled) is the recipient summary.",
  },
];

/** Static guidance shown on the upload screen. */
export function HowToUse() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">How to use</CardTitle>
        <CardDescription>Six quick steps from a Gmail export to a spreadsheet.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <div className="space-y-0.5">
                <p className="text-sm font-medium leading-none">{step.title}</p>
                <p className="text-xs text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 rounded-md border border-input bg-muted/40 p-3">
          <p className="text-xs font-medium">Custom rule cheat-sheet</p>
          <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
            <li>
              Wrap the exact text you want in <code className="rounded bg-muted px-1">( )</code> —
              the <strong>Group</strong> field picks which one (0 = whole match).
            </li>
            <li>
              Order ID from body → pattern{" "}
              <code className="rounded bg-muted px-1">Order\s*#?\s*(\d+)</code>, group{" "}
              <code className="rounded bg-muted px-1">1</code>.
            </li>
            <li>
              Value after a label (handles the full-width colon “：”) → pattern{" "}
              <code className="rounded bg-muted px-1">ID[:：]\s*([A-Za-z0-9]+)</code>.
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
