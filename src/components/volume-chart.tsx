"use client";

import { useState } from "react";
import { formatDay } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { DayVolume } from "@/lib/stats";

/** Settled volume rises above the waterline, failed volume hangs below it, on one shared scale. */
export function VolumeChart({ data }: { data: DayVolume[] }) {
  const [active, setActive] = useState(data.length - 1);
  const top = Math.max(1, ...data.map((d) => d.settled));
  const bottom = Math.max(0, ...data.map((d) => d.failed));
  const day = data[active];
  if (!day) return null;

  function onKeyDown(event: React.KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((i) => Math.min(data.length - 1, Math.max(0, i + step)));
  }

  const describe = (d: DayVolume) =>
    `${formatDay(d.date)}: ${formatMoney(d.settled, "EUR")} settled, ${formatMoney(d.failed, "EUR")} failed`;

  return (
    <figure className="chart">
      <figcaption>{describe(day)}</figcaption>
      <div
        className="columns"
        role="slider"
        tabIndex={0}
        aria-label="Volume by day"
        aria-valuemin={0}
        aria-valuemax={data.length - 1}
        aria-valuenow={active}
        aria-valuetext={describe(day)}
        onKeyDown={onKeyDown}
        style={{ gridTemplateRows: `${top}fr ${bottom}fr` }}
      >
        {data.map((d, i) => (
          <div
            key={d.date}
            className="column"
            data-active={i === active || undefined}
            onPointerEnter={() => setActive(i)}
            onPointerDown={() => setActive(i)}
          >
            <span className="settled" style={{ blockSize: `${(d.settled / top) * 100}%` }} />
            <span className="failed" style={{ blockSize: bottom ? `${(d.failed / bottom) * 100}%` : 0 }} />
          </div>
        ))}
      </div>
      <div className="axis">
        <span>{formatDay(data[0]?.date ?? day.date)}</span>
        <span className="key">
          <i className="settled" /> Settled <i className="failed" /> Failed
        </span>
        <span>{formatDay(data.at(-1)?.date ?? day.date)}</span>
      </div>
    </figure>
  );
}
