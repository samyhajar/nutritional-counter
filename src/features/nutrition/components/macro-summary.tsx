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
  if (!protein || !kcal || !carbs || !fat) return <p className="text-[13px] text-fg-muted">{t("macro.setTargets")}</p>;
  const size = compact ? 88 : 112;
  const stroke = compact ? 9 : 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ring-track)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={protein.over > 0 ? "var(--gold)" : "var(--accent)"}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - protein.ratio)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center tabular">
          <span className={compact ? "text-lg font-semibold leading-none" : "text-2xl font-semibold leading-none"}>{Math.round(protein.consumed)}</span>
          <span className="text-[10px] font-medium uppercase tracking-wide text-fg-muted">{t("macro.of", { target: Math.round(protein.target) })}</span>
        </div>
      </div>
      <dl className="flex min-w-0 flex-1 flex-col gap-2">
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
      <div className="flex items-baseline justify-between text-[12px] tabular">
        <dt className="font-medium text-fg-muted">
          {label}
          {incomplete ? <span title={t("macro.incompleteTitle")}> *</span> : null}
        </dt>
        <dd className="text-fg">
          {Math.round(p.consumed)} / {Math.round(p.target)} {unit}
          {p.over > 0 ? (
            <span className="ms-1 rounded-full bg-gold/20 px-1.5 text-[11px] font-medium text-gold">{t("macro.over", { amount: Math.round(p.over) })}</span>
          ) : (
            <span className="ms-1 text-fg-muted">{t("macro.left", { amount: Math.round(p.remaining) })}</span>
          )}
        </dd>
      </div>
      <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-ring-track">
        <div className={accent ? "h-full rounded-full bg-accent" : "h-full rounded-full bg-fg-muted/60"} style={{ width: `${Math.round(p.ratio * 100)}%` }} />
      </div>
    </div>
  );
}
