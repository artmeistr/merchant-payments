/** Amounts are integers in minor units (cents), so sums never pick up float errors. */
export type Currency = "EUR" | "USD" | "GBP";

export function formatMoney(minor: number, currency: Currency): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(minor / 100);
}

/** Parses user input like "12", "12.5" or "12,50" to minor units. Returns null when it is not an amount. */
export function parseMoney(input: string): number | null {
  const match = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}
