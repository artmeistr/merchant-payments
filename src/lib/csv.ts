import type { Payment } from "./payments";

const COLUMNS = ["id", "createdAt", "customer", "email", "amount", "refunded", "currency", "status", "method"] as const;

function escapeCell(value: string): string {
  // A leading =, +, - or @ would run as a formula when the file is opened in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(payments: readonly Payment[]): string {
  const rows = payments.map((p) =>
    COLUMNS.map((column) =>
      column === "amount" || column === "refunded" ? (p[column] / 100).toFixed(2) : escapeCell(p[column]),
    ).join(","),
  );
  return [COLUMNS.join(","), ...rows].join("\r\n");
}
