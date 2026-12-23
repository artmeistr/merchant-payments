"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useActionState, useRef } from "react";
import { formatMoney, type Currency } from "@/lib/money";
import { refund, type FormState } from "@/server/actions";

export function RefundDialog({ id, available, currency }: { id: string; available: number; currency: Currency }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();

  const [state, action, pending] = useActionState(async (previous: FormState, form: FormData) => {
    const result = await refund(id, previous, form);
    if (result.success) {
      dialog.current?.close();
      await queryClient.invalidateQueries({ queryKey: ["payments"] });
    }
    return result;
  }, {});

  return (
    <>
      <button className="primary" onClick={() => dialog.current?.showModal()}>
        Refund payment
      </button>
      <p role="status">{state.success}</p>
      {/* The native modal handles focus, Escape and the inert page behind it. */}
      <dialog ref={dialog} aria-labelledby="refund-title">
        <h1 id="refund-title">Refund payment</h1>
        <p className="muted">Up to {formatMoney(available, currency)} can go back to the customer.</p>
        <form action={action} className="stack">
          <label>
            Amount in {currency}
            <input
              key={available}
              name="amount"
              inputMode="decimal"
              autoComplete="off"
              defaultValue={(available / 100).toFixed(2)}
              aria-invalid={!!state.error}
              aria-describedby={state.error ? "refund-error" : undefined}
              autoFocus
              required
            />
          </label>
          <p role="alert" id="refund-error" className="error">
            {state.error}
          </p>
          <div className="actions">
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className="primary" disabled={pending}>
              {pending ? "Refunding…" : "Refund"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
