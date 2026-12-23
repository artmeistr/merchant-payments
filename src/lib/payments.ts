import { z } from "zod";
import type { Currency } from "./money";

export const STATUSES = ["succeeded", "pending", "failed", "refunded"] as const;
export const METHODS = ["card", "sepa", "wallet"] as const;
export const PAGE_SIZE = 12;

export type Status = (typeof STATUSES)[number];
export type Method = (typeof METHODS)[number];

export interface Payment {
  id: string;
  createdAt: string;
  customer: string;
  email: string;
  amount: number;
  refunded: number;
  currency: Currency;
  status: Status;
  method: Method;
  declineReason: string | null;
}

export interface PaymentsPage {
  items: Payment[];
  total: number;
  page: number;
  pages: number;
}

/** Filters live in the URL. Invalid values fall back to defaults, so an edited link never breaks the page. */
export const querySchema = z.object({
  q: z.string().trim().max(80).catch(""),
  status: z.enum(["all", ...STATUSES]).catch("all"),
  method: z.enum(["all", ...METHODS]).catch("all"),
  sort: z.enum(["newest", "oldest", "amount"]).catch("newest"),
  page: z.coerce.number().int().min(1).catch(1),
});

export type PaymentsQuery = z.infer<typeof querySchema>;

export const DEFAULT_QUERY: PaymentsQuery = { q: "", status: "all", method: "all", sort: "newest", page: 1 };

export function parseQuery(input: URLSearchParams | Record<string, string | string[] | undefined>): PaymentsQuery {
  return querySchema.parse(input instanceof URLSearchParams ? Object.fromEntries(input) : input);
}

/** Serializes only what differs from the defaults, which keeps links short. */
export function toSearch(query: PaymentsQuery): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_QUERY) as (keyof PaymentsQuery)[]) {
    if (query[key] !== DEFAULT_QUERY[key]) params.set(key, String(query[key]));
  }
  const search = params.toString();
  return search ? `?${search}` : "";
}

const COMPARE: Record<PaymentsQuery["sort"], (a: Payment, b: Payment) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  amount: (a, b) => b.amount - a.amount,
};

export function filterPayments(all: readonly Payment[], query: PaymentsQuery): Payment[] {
  const needle = query.q.toLowerCase();
  return all
    .filter(
      (p) =>
        (query.status === "all" || p.status === query.status) &&
        (query.method === "all" || p.method === query.method) &&
        (!needle || [p.id, p.customer, p.email].some((field) => field.toLowerCase().includes(needle))),
    )
    .sort(COMPARE[query.sort]);
}

export function paginate(items: Payment[], page: number): PaymentsPage {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  return { items: items.slice(start, start + PAGE_SIZE), total: items.length, page: current, pages };
}

export function refundable(payment: Payment): number {
  return payment.status === "succeeded" ? payment.amount - payment.refunded : 0;
}

export type RefundResult = { ok: true; payment: Payment } | { ok: false; error: string };

export function applyRefund(payment: Payment, amount: number): RefundResult {
  const available = refundable(payment);
  if (available === 0) return { ok: false, error: "This payment can't be refunded." };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: "Enter an amount above zero." };
  if (amount > available) return { ok: false, error: "The amount is more than what is left to refund." };
  const refunded = payment.refunded + amount;
  return {
    ok: true,
    payment: { ...payment, refunded, status: refunded === payment.amount ? "refunded" : "succeeded" },
  };
}
