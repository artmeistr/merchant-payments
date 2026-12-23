import type { Metadata } from "next";
import { PaymentsView } from "@/components/payments-view";
import { filterPayments, paginate, parseQuery } from "@/lib/payments";
import { requireSession } from "@/server/session";
import { listPayments } from "@/server/store";

export const metadata: Metadata = { title: "Payments" };

/** Renders the first result on the server. Later filter changes are fetched in the browser. */
export default async function PaymentsPage({ searchParams }: PageProps<"/payments">) {
  await requireSession();
  const query = parseQuery(await searchParams);
  const initial = paginate(filterPayments(await listPayments(), query), query.page);
  return (
    <>
      <h1>Payments</h1>
      <PaymentsView initialQuery={query} initialData={initial} renderedAt={new Date().getTime()} />
    </>
  );
}
