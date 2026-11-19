"use client";

import { useId, useState } from "react";

import { niceTicks } from "@/features/progress/domain/trend";
import { cn } from "@/lib/utils/cn";

export interface Bar {
  date: string;
  /** Null when the day was not logged: no bar is drawn, the slot stays empty. */
  value: number | null;
  target: number | null;
}

export interface BarChartProps {
  bars: Bar[];
  xLabels: { date: string; label: string }[];
  dateLabels: Record<string, string>;
  unit: string;
  valueLabel: string;
  targetLabel: string;
  notLoggedLabel: string;
  className?: string;
}

const W = 320;
const H = 150;
const PAD = { top: 10, right: 40, bottom: 22, left: 8 };

/** Single-hue column chart (one per day) with a target reference line and per-bar tooltip. */
export function BarChart({ bars, xLabels, dateLabels, unit, valueLabel, targetLabel, notLoggedLabel, className }: BarChartProps) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);

  const values = bars.flatMap((b) => (b.value === null ? [] : [b.value]));
  const targets = bars.flatMap((b) => (b.target === null ? [] : [b.target]));
  const max = Math.max(1, ...values, ...targets);
  const ticks = niceTicks(0, max * 1.05, 3);
  const top = ticks[ticks.length - 1] ?? max;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / Math.max(bars.length, 1);
  const barW = Math.min(24, Math.max(2, slot - 2));
  const sy = (v: number) => PAD.top + (1 - v / top) * plotH;
  const sx = (i: number) => PAD.left + i * slot + (slot - barW) / 2;
  const lastTarget = [...bars].reverse().find((b) => b.target !== null)?.target ?? null;
  const h = hover === null ? null : bars[hover];

  return (
    <div className={cn("relative", className)} dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-pan-y select-none text-[12px]" role="img" aria-labelledby={`${id}-title`} onPointerLeave={() => setHover(null)}>
        <title id={`${id}-title`}>{valueLabel}</title>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={sy(t)} y2={sy(t)} className="stroke-border" strokeWidth={1} />
            <text x={W - PAD.right + 6} y={sy(t) + 3} className="fill-fg-muted tabular">
              {t >= 10_000 ? `${Math.round(t / 1000)}K` : t}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const x = sx(i);
          if (b.value === null) {
            return <rect key={b.date} x={x - 1} y={PAD.top} width={barW + 2} height={plotH} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />;
          }
          const y = sy(b.value);
          const r = Math.min(4, barW / 2);
          const hgt = Math.max(0, H - PAD.bottom - y);
          // 4px rounded top, square at the baseline.
          const d = `M${x} ${H - PAD.bottom} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + barW - r} Q${x + barW} ${y} ${x + barW} ${y + r} V${H - PAD.bottom} Z`;
          return (
            <g key={b.date} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
              <rect x={x - 1} y={PAD.top} width={barW + 2} height={plotH} fill="transparent" />
              {hgt > 0 ? <path d={d} className={cn("fill-accent", hover !== null && hover !== i && "opacity-60")} /> : null}
            </g>
          );
        })}
        {lastTarget !== null ? (
          <g>
            <line x1={PAD.left} x2={W - PAD.right} y1={sy(lastTarget)} y2={sy(lastTarget)} className="stroke-fg" strokeWidth={1} />
            <text x={W - PAD.right - 2} y={sy(lastTarget) - 3} textAnchor="end" className="fill-fg">
              {targetLabel}
            </text>
          </g>
        ) : null}
        {xLabels.map((l, li) => {
          const i = bars.findIndex((b) => b.date === l.date);
          if (i < 0) return null;
          return (
            <text key={l.date} x={sx(i) + barW / 2} y={H - 6} textAnchor={li === 0 ? "start" : li === xLabels.length - 1 ? "end" : "middle"} className="fill-fg-muted">
              {l.label}
            </text>
          );
        })}
      </svg>
      {h ? (
        <div
          className="pointer-events-none absolute top-0 rounded-control border border-border-strong bg-surface-raised px-2.5 py-1.5 text-[13px] tabular"
          style={{ left: `${(sx(hover!) / W) * 100}%`, transform: sx(hover!) > W / 2 ? "translateX(calc(-100% - 8px))" : "translateX(8px)" }}
        >
          <p className="text-fg-muted">{dateLabels[h.date] ?? h.date}</p>
          <p>{h.value === null ? notLoggedLabel : `${valueLabel}: ${Math.round(h.value)} ${unit}`}</p>
          {h.target !== null ? (
            <p className="text-fg-muted">
              {targetLabel}: {Math.round(h.target)} {unit}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
