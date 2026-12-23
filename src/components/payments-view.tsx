"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import {
  METHODS,
  parseQuery,
  STATUSES,
  toSearch,
  type Method,
  type PaymentsPage,
  type PaymentsQuery,
} from "@/lib/payments";
import { Status } from "./status";

const METHOD_LABELS: Record<Method, string> = { card: "Card", sepa: "SEPA", wallet: "Wallet" };
const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

async function fetchPayments(query: PaymentsQuery, signal: AbortSignal): Promise<PaymentsPage> {
  const response = await fetch(`/api/payments${toSearch(query)}`, { signal });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

interface Props {
  initialQuery: PaymentsQuery;
  initialData: PaymentsPage;
  renderedAt: number;
}

export function PaymentsView({ initialQuery, initialData, renderedAt }: Props) {
  const pathname = usePathname();
  const query = parseQuery(new URLSearchParams(useSearchParams()));
  const search = toSearch(query);
  const isInitial = search === toSearch(initialQuery);

  const { data, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ["payments", query],
    queryFn: ({ signal }) => fetchPayments(query, signal),
    initialData: isInitial ? initialData : undefined,
    initialDataUpdatedAt: renderedAt,
    placeholderData: keepPreviousData,
  });

  // The URL is the only source of truth for filters. The native history API updates it
  // (and useSearchParams) without another server render.
  function update(patch: Partial<PaymentsQuery>, mode: "push" | "replace" = "push") {
    const next = toSearch({ ...query, page: 1, ...patch });
    window.history[mode === "push" ? "pushState" : "replaceState"](null, "", pathname + next);
  }

  return (
    <>
      <form className="filters" role="search" onSubmit={(event) => event.preventDefault()}>
        <SearchInput value={query.q} onChange={(q) => update({ q }, "replace")} />
        <label>
          Status
          <select value={query.status} onChange={(e) => update(parsePatch({ ...query, status: e.target.value }))}>
            <option value="all">Any status</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {capitalize(status)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Method
          <select value={query.method} onChange={(e) => update(parsePatch({ ...query, method: e.target.value }))}>
            <option value="all">Any method</option>
            {METHODS.map((method) => (
              <option key={method} value={method}>
                {METHOD_LABELS[method]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select value={query.sort} onChange={(e) => update(parsePatch({ ...query, sort: e.target.value }))}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="amount">Largest amount</option>
          </select>
        </label>
      </form>

      {isError && (
        <p role="alert" className="error">
          Payments didn&apos;t load. <button className="link" onClick={() => refetch()}>Try again</button>
        </p>
      )}

      {data && (
        <>
          <div className="summary">
            <p role="status">{data.total === 1 ? "1 payment" : `${data.total} payments`}</p>
            <a href={`/api/payments/export${toSearch({ ...query, page: 1 })}`} download>
              Export CSV
            </a>
          </div>
          {data.total === 0 ? (
            <div className="empty">
              <p>No payments match these filters.</p>
              <button onClick={() => update({ q: "", status: "all", method: "all" })}>Clear filters</button>
            </div>
          ) : (
            <PaymentsTable data={data} stale={isPlaceholderData} />
          )}
          {data.pages > 1 && (
            <nav className="pager" aria-label="Pages">
              <button disabled={data.page === 1} onClick={() => update({ page: data.page - 1 })}>
                Previous
              </button>
              <span>
                Page {data.page} of {data.pages}
              </span>
              <button disabled={data.page === data.pages} onClick={() => update({ page: data.page + 1 })}>
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </>
  );
}

function parsePatch(raw: Record<keyof PaymentsQuery, string | number>): Partial<PaymentsQuery> {
  const { q, status, method, sort } = parseQuery({ ...raw, page: "1", q: String(raw.q) } as Record<string, string>);
  return { q, status, method, sort };
}

/** Uncontrolled, so typing stays instant while the request waits for a pause. */
function SearchInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Follow changes that came from elsewhere: the back button or "Clear filters".
  useEffect(() => {
    if (input.current && input.current.value.trim() !== value) input.current.value = value;
  }, [value]);

  return (
    <label className="grow">
      Search
      <input
        ref={input}
        type="search"
        defaultValue={value}
        maxLength={80}
        placeholder="Customer, email or payment ID"
        onChange={(event) => {
          const next = event.target.value.trim();
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onChange(next), 250);
        }}
      />
    </label>
  );
}

function PaymentsTable({ data, stale }: { data: PaymentsPage; stale: boolean }) {
  return (
    <div className="table-wrapper" role="region" aria-label="Payments" tabIndex={0} aria-busy={stale}>
      <table>
        <thead>
          <tr>
            <th scope="col">Customer</th>
            <th scope="col">Date (UTC)</th>
            <th scope="col">Method</th>
            <th scope="col">Status</th>
            <th scope="col" className="amount">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((p) => (
            <tr key={p.id}>
              <th scope="row">
                <Link href={`/payments/${p.id}`}>{p.customer}</Link>
                <small>{p.email}</small>
              </th>
              <td data-label="Date">{formatDate(p.createdAt)}</td>
              <td data-label="Method">{METHOD_LABELS[p.method]}</td>
              <td data-label="Status">
                <Status value={p.status} />
              </td>
              <td data-label="Amount" className="amount">
                {formatMoney(p.amount, p.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
