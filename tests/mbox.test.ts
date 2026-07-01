import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { splitMbox } from "@/lib/mbox/split";
import { parseEmails } from "@/lib/mbox/parse";
import type { NormalizedEmail } from "@/lib/types";

const fixture = readFileSync(
  fileURLToPath(new URL("./fixtures/sample.mbox", import.meta.url)),
  "latin1",
);

describe("splitMbox", () => {
  it("splits the mbox into one chunk per message", () => {
    const chunks = splitMbox(fixture);
    expect(chunks).toHaveLength(3);
  });

  it("drops the 'From ' postmark line, leaving real headers first", () => {
    const [first] = splitMbox(fixture);
    expect(first.startsWith("From:")).toBe(true);
  });

  it("does not split on 'From ' appearing mid-body", () => {
    // message 2's body contains 'From the team.'
    expect(splitMbox(fixture)).toHaveLength(3);
  });

  it("returns no chunks for empty input", () => {
    expect(splitMbox("")).toHaveLength(0);
  });
});

describe("parseEmails", () => {
  let emails: NormalizedEmail[];

  it("parses every message", async () => {
    emails = await parseEmails(fixture);
    expect(emails).toHaveLength(3);
  });

  it("normalizes headers, addresses and dates", async () => {
    const [m1] = await parseEmails(fixture);
    expect(m1.subject).toBe("Order 12345");
    expect(m1.from.address).toBe("one@example.com");
    expect(m1.toAddresses).toEqual(["alice@example.com"]);
    expect(m1.date).toBe("2024-01-10T10:00:00.000Z");
    expect(m1.headers["x-gmail-labels"]).toBe("Inbox,Orders");
  });

  it("captures all recipients of a multi-recipient message", async () => {
    const emails = await parseEmails(fixture);
    expect(emails[1].toAddresses).toEqual(["bob@example.com", "alice@example.com"]);
  });
});
