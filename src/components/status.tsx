import type { Status as Value } from "@/lib/payments";

const LABELS: Record<Value, string> = {
  succeeded: "Succeeded",
  pending: "Pending",
  failed: "Failed",
  refunded: "Refunded",
};

export function Status({ value }: { value: Value }) {
  return (
    <span className="status" data-status={value}>
      {LABELS[value]}
    </span>
  );
}
