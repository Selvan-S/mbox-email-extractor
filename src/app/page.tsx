import { ExtractorFlow } from "@/components/extractor/ExtractorFlow";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <header className="mb-8 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Email Extractor</h1>
        <p className="text-sm text-muted-foreground">
          Turn a Gmail .mbox export into an Excel spreadsheet — pick the columns you need.
        </p>
      </header>
      <ExtractorFlow />
    </main>
  );
}
