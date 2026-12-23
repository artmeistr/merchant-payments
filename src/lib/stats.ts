import type { Payment } from "./payments";

export interface DayVolume {
  date: string;
  settled: number;
  failed: number;
}

const DAY = 86_400_000;

/** Settled and failed EUR volume per UTC day, oldest first. Days without payments are kept as zeros. */
export function dailyVolume(payments: readonly Payment[], days: number, now: Date): DayVolume[] {
  const byDate = new Map<string, DayVolume>();
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getTime() - i * DAY).toISOString().slice(0, 10);
    byDate.set(date, { date, settled: 0, failed: 0 });
  }
  for (const p of payments) {
    const day = byDate.get(p.createdAt.slice(0, 10));
    if (!day || p.currency !== "EUR") continue;
    if (p.status === "failed") day.failed += p.amount;
    else if (p.status !== "pending") day.settled += p.amount - p.refunded;
  }
  return [...byDate.values()];
}

/** Share of finished attempts that went through. Pending payments don't count either way. */
export function successRate(payments: readonly Payment[]): number | null {
  const finished = payments.filter((p) => p.status !== "pending");
  if (finished.length === 0) return null;
  return finished.filter((p) => p.status !== "failed").length / finished.length;
}

export function declineReasons(payments: readonly Payment[]): { reason: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const { declineReason } of payments) {
    if (declineReason) counts.set(declineReason, (counts.get(declineReason) ?? 0) + 1);
  }
  return [...counts].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count);
}
