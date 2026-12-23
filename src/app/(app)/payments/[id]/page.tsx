import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RefundDialog } from "@/components/refund-dialog";
import { Status } from "@/components/status";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { refundable } from "@/lib/payments";
import { requireSession } from "@/server/session";
import { getPayment } from "@/server/store";

export const metadata: Metadata = { title: "Payment" };

export default async function PaymentPage({ params }: PageProps<"/payments/[id]">) {
  await requireSession();
  const payment = await getPayment((await params).id);
  if (!payment) notFound();
  const available = refundable(payment);

  return (
    <article className="payment">
      <Link href="/payments">All payments</Link>
      <h1>
        {formatMoney(payment.amount, payment.currency)} from {payment.customer}
      </h1>
      <dl>
        <dt>Status</dt>
        <dd>
          <Status value={payment.status} />
        </dd>
        {payment.declineReason && (
          <>
            <dt>Reason</dt>
            <dd>{payment.declineReason}</dd>
          </>
        )}
        <dt>Refunded</dt>
        <dd>{formatMoney(payment.refunded, payment.currency)}</dd>
        <dt>Date (UTC)</dt>
        <dd>{formatDate(payment.createdAt)}</dd>
        <dt>Email</dt>
        <dd>{payment.email}</dd>
        <dt>Payment ID</dt>
        <dd>{payment.id}</dd>
      </dl>
      {available > 0 && <RefundDialog id={payment.id} available={available} currency={payment.currency} />}
    </article>
  );
}
