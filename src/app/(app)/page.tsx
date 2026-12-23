import Link from "next/link";
import { Status } from "@/components/status";
import { VolumeChart } from "@/components/volume-chart";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { DEFAULT_QUERY, filterPayments, toSearch } from "@/lib/payments";
import { dailyVolume, declineReasons, successRate } from "@/lib/stats";
import { requireSession } from "@/server/session";
import { listPayments } from "@/server/store";

const DAYS = 30;

export default async function OverviewPage() {
  await requireSession();
  const all = await listPayments();
  const volume = dailyVolume(all, DAYS, new Date());
  const since = volume[0]?.date ?? "";
  const recent = all.filter((p) => p.createdAt >= since);
  const settled = volume.reduce((sum, day) => sum + day.settled, 0);
  const rate = successRate(recent);
  const declines = declineReasons(recent);
  const mostDeclines = declines[0]?.count ?? 1;
  const latest = filterPayments(all, DEFAULT_QUERY).slice(0, 5);

  return (
    <>
      <h1>
        {formatMoney(settled, "EUR")} settled in the last {DAYS} days
      </h1>
      <p className="muted lead">
        {rate === null ? "No finished payments yet." : `${(rate * 100).toFixed(1)}% of payment attempts went through.`}{" "}
        The total counts euro payments, after refunds.
      </p>
      <VolumeChart data={volume} />
      <div className="split">
        <section aria-labelledby="latest">
          <h2 id="latest">Latest payments</h2>
          <ul className="latest">
            {latest.map((p) => (
              <li key={p.id}>
                <Link href={`/payments/${p.id}`}>{p.customer}</Link>
                <span className="amount">{formatMoney(p.amount, p.currency)}</span>
                <span className="muted">{formatDate(p.createdAt)}</span>
                <Status value={p.status} />
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="declines">
          <h2 id="declines">Why payments fail</h2>
          <ul className="bars">
            {declines.map(({ reason, count }) => (
              <li key={reason}>
                <span>{reason}</span>
                <span className="amount">{count}</span>
                <span className="bar" style={{ inlineSize: `${(count / mostDeclines) * 100}%` }} />
              </li>
            ))}
          </ul>
          <Link href={`/payments${toSearch({ ...DEFAULT_QUERY, status: "failed" })}`}>See failed payments</Link>
        </section>
      </div>
    </>
  );
}
