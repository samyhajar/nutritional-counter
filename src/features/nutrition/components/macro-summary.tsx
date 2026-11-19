"use client";

import { useI18n } from "@/lib/i18n/client";

import type { GoalProgress } from "../domain/nutrients";

interface MacroSummaryProps {
  protein: GoalProgress | null;
  kcal: GoalProgress | null;
  carbs: GoalProgress | null;
  fat: GoalProgress | null;
  incomplete?: string[];
  compact?: boolean;
}

/** Protein ring as the primary metric, energy/carbs/fat as bars. Over-target is labelled, never a negative number. */
export function MacroSummary({ protein, kcal, carbs, fat, incomplete = [], compact = false }: MacroSummaryProps) {
  const { t } = useI18n();
  if (!protein || !kcal || !carbs || !fat) return <p className="text-[16px]">{t("macro.setTargets")}</p>;
  const size = compact ? 88 : 112;
  const stroke = compact ? 8 : 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ring-track)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={protein.over > 0 ? "var(--warn)" : "var(--accent)"}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - protein.ratio)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            className="transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center tabular">
          <span className={compact ? "text-[22px] font-medium leading-none" : "t-stat"}>{Math.round(protein.consumed)}</span>
          <span className="mt-1 text-[13px] font-medium text-fg-muted">{t("macro.of", { target: Math.round(protein.target) })}</span>
        </div>
      </div>
      <dl className="flex min-w-0 flex-1 flex-col gap-2.5">
        <Line label={t("macro.protein")} unit={t("unit.g")} p={protein} accent incomplete={incomplete.includes("proteinG")} />
        <Line label={t("macro.energy")} unit={t("unit.kcal")} p={kcal} incomplete={incomplete.includes("kcal")} />
        <Line label={t("macro.carbs")} unit={t("unit.g")} p={carbs} incomplete={incomplete.includes("carbsG")} />
        <Line label={t("macro.fat")} unit={t("unit.g")} p={fat} incomplete={incomplete.includes("fatG")} />
      </dl>
    </div>
  );
}

function Line({ label, unit, p, accent = false, incomplete }: { label: string; unit: string; p: GoalProgress; accent?: boolean; incomplete: boolean }) {
  const { t } = useI18n();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[13px] tabular">
        <dt className="font-medium text-fg-muted">
          {label}
          {incomplete ? <span title={t("macro.incompleteTitle")}> *</span> : null}
        </dt>
        <dd className="truncate text-fg">
          {Math.round(p.consumed)} / {Math.round(p.target)} {unit}
          {p.over > 0 ? (
            <span className="ms-1 font-medium text-warn">{t("macro.over", { amount: Math.round(p.over) })}</span>
          ) : (
            <span className="ms-1 text-fg-muted">{t("macro.left", { amount: Math.round(p.remaining) })}</span>
          )}
        </dd>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ring-track">
        <div className={accent ? "h-full rounded-full bg-accent" : "h-full rounded-full bg-fg-muted/60"} style={{ width: `${Math.round(Math.min(1, p.ratio) * 100)}%` }} />
      </div>
    </div>
  );
}
