import { describe, expect, it } from "vitest";
import type { NormalizedEmail } from "@/lib/types";
import { applyRule, testRuleAgainst } from "@/lib/extract/rules";
import { filterByDateRange } from "@/lib/extract/filter";
import { recipientSummary } from "@/lib/extract/aggregate";
import { formatDateTime } from "@/lib/extract/fields";

function makeEmail(overrides: Partial<NormalizedEmail>): NormalizedEmail {
  return {
    from: { name: "", address: "" },
    toAddresses: [],
    to: "",
    cc: "",
    bcc: "",
    subject: "",
    date: null,
    messageId: "",
    inReplyTo: "",
    replyTo: "",
    text: "",
    html: "",
    attachments: [],
    headers: {},
    ...overrides,
  };
}

const sample: NormalizedEmail[] = [
  makeEmail({
    toAddresses: ["alice@example.com"],
    date: "2024-01-10T10:00:00.000Z",
    text: "Your Order #12345 is shipped.",
  }),
  makeEmail({
    toAddresses: ["bob@example.com", "alice@example.com"],
    date: "2024-02-15T09:00:00.000Z",
    text: "Just saying hello.",
  }),
  makeEmail({
    toAddresses: ["alice@example.com"],
    date: "2024-03-20T14:30:00.000Z",
    text: "Invoice attached.",
  }),
];

describe("applyRule", () => {
  it("extracts a capture group from the body", () => {
    const value = applyRule(sample[0], {
      source: "text",
      pattern: "Order\\s*#?\\s*(\\d+)",
      captureGroup: 1,
    });
    expect(value).toBe("12345");
  });

  it("returns empty string on no match", () => {
    const value = applyRule(sample[1], {
      source: "text",
      pattern: "Order\\s*#?\\s*(\\d+)",
    });
    expect(value).toBe("");
  });

  it("returns empty string on an invalid regex instead of throwing", () => {
    const value = applyRule(sample[0], {
      source: "text",
      pattern: "(unclosed",
    });
    expect(value).toBe("");
  });

  it("falls back to the whole match when the pattern has no capture group", () => {
    const value = applyRule(sample[0], {
      source: "text",
      pattern: "Order",
      captureGroup: 1,
    });
    expect(value).toBe("Order");
  });

  it("extracts a value after a full-width colon label (Japanese)", () => {
    const email = makeEmail({ text: "ID： fukuoka0144\n仮パスワード： nguf0khu" });
    expect(
      applyRule(email, {
        source: "text",
        pattern: "ID[:：]\\s*([A-Za-z0-9]+)",
        captureGroup: 1,
      }),
    ).toBe("fukuoka0144");
    expect(
      applyRule(email, {
        source: "text",
        pattern: "仮パスワード[:：]\\s*([A-Za-z0-9]+)",
        captureGroup: 1,
      }),
    ).toBe("nguf0khu");
  });
});

describe("testRuleAgainst", () => {
  it("counts matches and collects distinct samples", () => {
    const result = testRuleAgainst(sample, {
      source: "text",
      pattern: "Order\\s*#?\\s*(\\d+)",
      captureGroup: 1,
    });
    expect(result.total).toBe(3);
    expect(result.matched).toBe(1);
    expect(result.samples).toEqual(["12345"]);
  });

  it("reports zero matches without throwing", () => {
    const result = testRuleAgainst(sample, {
      source: "text",
      pattern: "nonexistent-(\\d+)",
    });
    expect(result.matched).toBe(0);
    expect(result.samples).toEqual([]);
  });
});

describe("filterByDateRange", () => {
  it("returns all emails when no bounds are given", () => {
    expect(filterByDateRange(sample)).toHaveLength(3);
  });

  it("includes only emails within an inclusive range", () => {
    const result = filterByDateRange(sample, "2024-02-01", "2024-02-28");
    expect(result).toHaveLength(1);
    expect(result[0].date).toBe("2024-02-15T09:00:00.000Z");
  });

  it("treats the 'to' bound as the whole day (inclusive)", () => {
    const result = filterByDateRange(sample, "2024-03-20", "2024-03-20");
    expect(result).toHaveLength(1);
  });

  it("excludes undated emails when a bound is active", () => {
    const withUndated = [...sample, makeEmail({ toAddresses: ["x@e.com"], date: null })];
    expect(filterByDateRange(withUndated, "2024-01-01")).toHaveLength(3);
  });
});

describe("recipientSummary", () => {
  it("counts repeats per recipient with first/last dates", () => {
    const rows = recipientSummary(sample);
    const alice = rows.find((r) => r.toEmail === "alice@example.com");
    const bob = rows.find((r) => r.toEmail === "bob@example.com");

    expect(alice).toMatchObject({
      count: 3,
      firstDate: "2024-01-10T10:00:00.000Z",
      lastDate: "2024-03-20T14:30:00.000Z",
    });
    expect(bob).toMatchObject({ count: 1 });
  });

  it("sorts by count descending", () => {
    const rows = recipientSummary(sample);
    expect(rows[0].toEmail).toBe("alice@example.com");
  });

  it("gives a single-occurrence recipient equal first and last dates", () => {
    const bob = recipientSummary(sample).find((r) => r.toEmail === "bob@example.com");
    expect(bob?.firstDate).toBe(bob?.lastDate);
  });
});

describe("formatDateTime", () => {
  it("formats ISO as 'YYYY-MM-DD HH:mm:ss'", () => {
    expect(formatDateTime("2024-01-10T10:00:00.000Z")).toBe("2024-01-10 10:00:00");
  });

  it("returns empty string for null", () => {
    expect(formatDateTime(null)).toBe("");
  });
});
