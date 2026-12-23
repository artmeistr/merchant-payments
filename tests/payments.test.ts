import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { formatMoney, parseMoney } from "@/lib/money";
import {
  applyRefund,
  DEFAULT_QUERY,
  filterPayments,
  paginate,
  parseQuery,
  toSearch,
  type Payment,
} from "@/lib/payments";
import { openSession, sealSession } from "@/lib/session-token";
import { dailyVolume, successRate } from "@/lib/stats";

const payment = (over: Partial<Payment> = {}): Payment => ({
  id: "pay_1",
  createdAt: "2026-03-10T10:00:00.000Z",
  customer: "Marta Holm",
  email: "marta@example.com",
  amount: 5000,
  refunded: 0,
  currency: "EUR",
  status: "succeeded",
  method: "card",
  declineReason: null,
  ...over,
});

describe("money", () => {
  it.each([
    ["12", 1200],
    ["12.5", 1250],
    ["12,05", 1205],
    [" 0.99 ", 99],
  ])("parses %s", (input, expected) => expect(parseMoney(input)).toBe(expected));

  it.each(["", "-5", "1.234", "abc", "1e3"])("rejects %j", (input) => expect(parseMoney(input)).toBeNull());

  it("formats minor units", () => expect(formatMoney(123456, "EUR")).toBe("€1,234.56"));
});

describe("query", () => {
  it("falls back to defaults on bad values", () => {
    expect(parseQuery({ status: "nope", page: "-2", sort: ["a", "b"] })).toEqual(DEFAULT_QUERY);
  });

  it("round-trips through the URL and omits defaults", () => {
    const query = { ...DEFAULT_QUERY, q: "a&b", status: "failed" as const, page: 3 };
    expect(toSearch(DEFAULT_QUERY)).toBe("");
    expect(parseQuery(new URLSearchParams(toSearch(query)))).toEqual(query);
  });
});

describe("filterPayments", () => {
  const all = [
    payment(),
    payment({ id: "pay_2", customer: "Omar Ito", email: "omar@example.com", status: "failed", amount: 900 }),
    payment({ id: "pay_3", createdAt: "2026-03-11T10:00:00.000Z", amount: 7000 }),
  ];
  const ids = (over: object) => filterPayments(all, { ...DEFAULT_QUERY, ...over }).map((p) => p.id);

  it("searches without case", () => expect(ids({ q: "OMAR" })).toEqual(["pay_2"]));
  it("combines filters", () => expect(ids({ q: "marta", status: "failed" })).toEqual([]));
  it("sorts by amount", () => expect(ids({ sort: "amount" })).toEqual(["pay_3", "pay_1", "pay_2"]));
  it("clamps a page past the end", () => expect(paginate(all, 99)).toMatchObject({ page: 1, pages: 1, total: 3 }));
});

describe("applyRefund", () => {
  it("keeps a partly refunded payment succeeded", () => {
    expect(applyRefund(payment(), 2000)).toMatchObject({ ok: true, payment: { refunded: 2000, status: "succeeded" } });
  });
  it("marks a full refund, counting earlier ones", () => {
    expect(applyRefund(payment({ refunded: 2000 }), 3000)).toMatchObject({ payment: { status: "refunded" } });
  });
  it.each([0, -1, 5001, 10.5])("rejects %d", (amount) => expect(applyRefund(payment(), amount).ok).toBe(false));
  it("rejects a failed payment", () => expect(applyRefund(payment({ status: "failed" }), 100).ok).toBe(false));
});

describe("stats", () => {
  it("fills empty days and subtracts refunds", () => {
    const days = dailyVolume([payment({ refunded: 1000 })], 2, new Date("2026-03-11T12:00:00Z"));
    expect(days).toEqual([
      { date: "2026-03-10", settled: 4000, failed: 0 },
      { date: "2026-03-11", settled: 0, failed: 0 },
    ]);
  });
  it("ignores pending payments in the success rate", () => {
    expect(successRate([payment(), payment({ status: "failed" }), payment({ status: "pending" })])).toBe(0.5);
    expect(successRate([])).toBeNull();
  });
});

describe("csv", () => {
  it("quotes commas and defuses formulas", () => {
    const [, row] = toCsv([payment({ customer: '=1+1,"x"' })]).split("\r\n");
    expect(row).toContain(`"'=1+1,""x"""`);
    expect(row).toContain("50.00");
  });
});

describe("session token", () => {
  const session = { email: "demo@example.com", expiresAt: 2000 };
  const token = sealSession(session, "secret");

  it("opens its own token", () => expect(openSession(token, "secret", 1000)).toEqual(session));
  it("rejects an expired token", () => expect(openSession(token, "secret", 3000)).toBeNull());
  it("rejects another secret", () => expect(openSession(token, "other", 1000)).toBeNull());
  it("rejects a changed payload", () => {
    const forged = Buffer.from(JSON.stringify({ ...session, expiresAt: 9e15 })).toString("base64url");
    expect(openSession(`${forged}.${token.split(".")[1]}`, "secret", 1000)).toBeNull();
  });
});
