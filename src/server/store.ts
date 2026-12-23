import "server-only";
import type { Currency } from "@/lib/money";
import { applyRefund, type Method, type Payment, type RefundResult, type Status } from "@/lib/payments";

/**
 * In-memory demo store. Data is generated from a fixed seed, so every start gives the same
 * payments. Replacing this file with a database client leaves the rest of the app unchanged.
 */
const FIRST = ["Marta", "Jonas", "Aiko", "Pavel", "Lucia", "Omar", "Freya", "Tomas", "Nadia", "Ruben", "Ines", "Karol"];
const LAST = ["Holm", "Okafor", "Lindqvist", "Varga", "Moreau", "Santos", "Ito", "Kowalska", "Berg", "Rossi"];
const DECLINES = ["Insufficient funds", "Card expired", "Bank declined", "3-D Secure failed"];

function seeded(seed: number) {
  // mulberry32
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createPayments(count: number, now: number): Payment[] {
  const random = seeded(20);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)] as T;
  return Array.from({ length: count }, (_, i) => {
    const first = pick(FIRST);
    const last = pick(LAST);
    const roll = random();
    const status: Status = roll < 0.8 ? "succeeded" : roll < 0.91 ? "failed" : roll < 0.96 ? "refunded" : "pending";
    const amount = Math.round(900 + random() ** 3 * 60_000);
    return {
      id: `pay_${(48_211 + i * 7919).toString(36)}`,
      createdAt: new Date(now - random() * 45 * 86_400_000).toISOString(),
      customer: `${first} ${last}`,
      email: `${first}.${last}@example.com`.toLowerCase(),
      amount,
      refunded: status === "refunded" ? amount : 0,
      currency: pick<Currency>(["EUR", "EUR", "EUR", "EUR", "USD", "GBP"]),
      status,
      method: pick<Method>(["card", "card", "card", "sepa", "wallet"]),
      declineReason: status === "failed" ? pick(DECLINES) : null,
    };
  });
}

// Pages and route handlers are bundled separately; globalThis gives them one shared copy.
const shared = globalThis as typeof globalThis & { __payments?: Map<string, Payment> };
const payments = (shared.__payments ??= new Map(createPayments(420, Date.now()).map((p) => [p.id, p])));

export async function listPayments(): Promise<Payment[]> {
  return [...payments.values()];
}

export async function getPayment(id: string): Promise<Payment | null> {
  return payments.get(id) ?? null;
}

export async function refundPayment(id: string, amount: number): Promise<RefundResult> {
  const payment = payments.get(id);
  if (!payment) return { ok: false, error: "Payment not found." };
  const result = applyRefund(payment, amount);
  if (result.ok) payments.set(id, result.payment);
  return result;
}
