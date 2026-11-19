"use client";

import { useId, useMemo, useRef, useState } from "react";

import { niceTicks } from "@/features/progress/domain/trend";
import { cn } from "@/lib/utils/cn";

export interface ChartPoint {
  date: string;
  value: number;
}

export interface LineChartProps {
  /** Individual measurements, drawn as dots (muted). */
  points: ChartPoint[];
  /** Smoothed or derived series, drawn as the accent line. */
  line?: ChartPoint[];
  /** Full x-domain, inclusive; dates are "YYYY-MM-DD". */
  from: string;
  to: string;
  /** Pre-formatted x-axis tick labels (the server knows the locale). */
  xLabels: { date: string; label: string }[];
  /** Pre-formatted tooltip date per date key. */
  dateLabels: Record<string, string>;
  unit: string;
  decimals?: number;
  pointsLabel: string;
  lineLabel?: string;
  className?: string;
}

const W = 320;
const H = 160;
const PAD = { top: 12, right: 44, bottom: 22, left: 8 };

function dayIndex(date: string): number {
  return Math.round(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / 86_400_000);
}

/** Single-hue line/dot chart with a crosshair tooltip. Always LTR: time reads left to right. */
export function LineChart({ points, line = [], from, to, xLabels, dateLabels, unit, decimals = 1, pointsLabel, lineLabel, className }: LineChartProps) {
  const id = useId();
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<string | null>(null);

  const model = useMemo(() => {
    const x0 = dayIndex(from);
    const x1 = Math.max(dayIndex(to), x0 + 1);
    const all = [...points, ...line].map((p) => p.value);
    const min = all.length ? Math.min(...all) : 0;
    const max = all.length ? Math.max(...all) : 1;
    const padV = (max - min) * 0.15 || 0.5;
    const ticks = niceTicks(min - padV, max + padV, 4);
    const y0 = ticks[0] ?? min;
    const y1 = ticks[ticks.length - 1] ?? max;
    const sx = (d: string) => PAD.left + ((dayIndex(d) - x0) / (x1 - x0)) * (W - PAD.left - PAD.right);
    const sy = (v: number) => PAD.top + (1 - (v - y0) / (y1 - y0 || 1)) * (H - PAD.top - PAD.bottom);
    const path = line.map((p, i) => `${i ? "L" : "M"}${sx(p.date).toFixed(1)} ${sy(p.value).toFixed(1)}`).join(" ");
    const dates = Array.from(new Set([...points, ...line].map((p) => p.date))).sort();
    return { ticks, sx, sy, path, dates };
  }, [points, line, from, to]);

  const fmt = (v: number) => v.toFixed(decimals);
  const byDate = (d: string) => ({ point: points.find((p) => p.date === d), lineV: line.find((p) => p.date === d) });

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const svg = ref.current;
    if (!svg || model.dates.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let best = model.dates[0]!;
    let bestD = Infinity;
    for (const d of model.dates) {
      const dist = Math.abs(model.sx(d) - x);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    setHover(best);
  }

  const h = hover ? byDate(hover) : null;
  const last = line[line.length - 1] ?? points[points.length - 1];

  return (
    <div className={cn("relative", className)} dir="ltr">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-pan-y select-none text-[12px]"
        role="img"
        aria-labelledby={`${id}-title`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <title id={`${id}-title`}>{lineLabel ? `${pointsLabel} · ${lineLabel}` : pointsLabel}</title>
        {model.ticks.map((tck) => (
          <g key={tck}>
            <line x1={PAD.left} x2={W - PAD.right} y1={model.sy(tck)} y2={model.sy(tck)} className="stroke-border" strokeWidth={1} />
            <text x={W - PAD.right + 6} y={model.sy(tck) + 3} className="fill-fg-muted tabular">
              {fmt(tck)}
            </text>
          </g>
        ))}
        {xLabels.map((l, i) => (
          <text key={l.date} x={model.sx(l.date)} y={H - 6} textAnchor={i === 0 ? "start" : i === xLabels.length - 1 ? "end" : "middle"} className="fill-fg-muted">
            {l.label}
          </text>
        ))}
        {model.path ? <path d={model.path} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /> : null}
        {points.map((p) => (
          <circle key={`${p.date}-${p.value}`} cx={model.sx(p.date)} cy={model.sy(p.value)} r={4} className={cn("stroke-surface", line.length && lineLabel ? "fill-fg-muted" : "fill-accent")} strokeWidth={2} />
        ))}
        {hover ? <line x1={model.sx(hover)} x2={model.sx(hover)} y1={PAD.top} y2={H - PAD.bottom} className="stroke-fg-muted" strokeWidth={1} /> : null}
        {last && !hover ? (
          // End label sits to the right of the last point, or to its left when that would run into the axis ticks.
          <text
            x={model.sx(last.date) > W - PAD.right - 40 ? model.sx(last.date) - 7 : model.sx(last.date) + 7}
            y={model.sy(last.value) - 7}
            textAnchor={model.sx(last.date) > W - PAD.right - 40 ? "end" : "start"}
            className="fill-fg font-medium tabular"
          >
            {fmt(last.value)}
          </text>
        ) : null}
      </svg>
      {hover && h ? (
        <div
          className="pointer-events-none absolute top-0 rounded-control border border-border-strong bg-surface-raised px-2.5 py-1.5 text-[13px] tabular"
          style={{ left: `${(model.sx(hover) / W) * 100}%`, transform: model.sx(hover) > W / 2 ? "translateX(calc(-100% - 8px))" : "translateX(8px)" }}
        >
          <p className="text-fg-muted">{dateLabels[hover] ?? hover}</p>
          {h.point ? (
            <p>
              <span className="me-1 inline-block size-2 rounded-full bg-fg-muted" aria-hidden />
              {pointsLabel}: {fmt(h.point.value)} {unit}
            </p>
          ) : null}
          {h.lineV && lineLabel ? (
            <p>
              <span className="me-1 inline-block h-0.5 w-3 bg-accent align-middle" aria-hidden />
              {lineLabel}: {fmt(h.lineV.value)} {unit}
            </p>
          ) : null}
        </div>
      ) : null}
      {lineLabel ? (
        <ul className="mt-2 flex gap-4 text-[13px] text-fg-muted">
          <li>
            <span className="me-1 inline-block size-2 rounded-full bg-fg-muted" aria-hidden />
            {pointsLabel}
          </li>
          <li>
            <span className="me-1 inline-block h-0.5 w-3 bg-accent align-middle" aria-hidden />
            {lineLabel}
          </li>
        </ul>
      ) : null}
    </div>
  );
}
