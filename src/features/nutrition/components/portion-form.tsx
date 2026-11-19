"use client";

import { Minus, Plus } from "lucide-react";
import { useActionState, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { initialActionState } from "@/features/profile/action-state";
import { useI18n } from "@/lib/i18n/client";

import { buildSnapshot, SLOT_ORDER, type FoodLike, type MealSlot } from "../domain/entry";
import { saveEntryAction } from "../server/actions";
import { MACRO_COLOR } from "./macro-summary";

export interface PortionFood extends FoodLike {
  id: string;
  name: string;
  servings: { label: string; grams: number }[];
}

interface PortionFormProps {
  food: PortionFood;
  date: string;
  slot: MealSlot;
  entry?: { id: string; quantity: number; unit: "g" | "ml" | "serving"; servingLabel: string | null; note: string | null };
}

export function PortionForm({ food, date, slot, entry }: PortionFormProps) {
  const { t, tr } = useI18n();
  const [state, action, pending] = useActionState(saveEntryAction, initialActionState);
  const defaultServing = food.servings[0] ?? null;
  const [unit, setUnit] = useState<"g" | "ml" | "serving">(entry?.unit ?? (defaultServing ? "serving" : food.basis === "per_100ml" ? "ml" : "g"));
  const [servingLabel, setServingLabel] = useState(entry?.servingLabel ?? defaultServing?.label ?? "");
  const [quantity, setQuantity] = useState(entry ? String(entry.quantity) : defaultServing ? "1" : "100");
  const [clientId] = useState(() => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now())));

  const serving = food.servings.find((s) => s.label === servingLabel) ?? null;
  const preview = useMemo(() => {
    const q = Number(quantity);
    if (!(q > 0)) return null;
    try {
      return buildSnapshot(food, { quantity: q, unit, servingGrams: serving?.grams ?? null });
    } catch {
      return null;
    }
  }, [food, quantity, unit, serving]);

  const presets = unit === "serving" ? [0.5, 1, 2, 3, 4] : unit === "ml" ? [100, 200, 250, 300, 500] : [50, 100, 150, 200, 250];
  const step = unit === "serving" ? 0.5 : 5;
  const unitLabel = (u: "g" | "ml" | "serving") => (u === "serving" ? t("portion.serving") : u === "g" ? t("portion.grams") : t("portion.millilitres"));
  const unitShort = (u: "g" | "ml") => (u === "g" ? t("unit.g") : t("unit.ml"));

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {entry ? <input type="hidden" name="entryId" value={entry.id} /> : <input type="hidden" name="clientId" value={clientId} />}
      <input type="hidden" name="foodItemId" value={food.id} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="unit" value={unit} />
      <input type="hidden" name="servingLabel" value={servingLabel} />

      <div className="flex gap-2" role="group" aria-label={t("portion.unit")}>
        {(["serving", "g", "ml"] as const)
          .filter((u) => u !== "serving" || food.servings.length > 0)
          .map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={unit === u}
              className="chip flex-1"
              onClick={() => {
                setUnit(u);
                setQuantity(u === "serving" ? "1" : u === "ml" ? "250" : "100");
              }}
            >
              {unitLabel(u)}
            </button>
          ))}
      </div>

      {unit === "serving" ? (
        <Field label={t("portion.serving")} htmlFor="servingPick">
          <Select id="servingPick" value={servingLabel} onChange={(e) => setServingLabel(e.target.value)}>
            {food.servings.map((s) => (
              <option key={s.label} value={s.label}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <Field label={unit === "serving" ? t("portion.howMany") : unitLabel(unit)} htmlFor="quantity" error={tr(state.errors?.quantity)}>
        <div className="flex items-center gap-2">
          <button type="button" aria-label={t("portion.less")} className="btn btn-secondary btn-lg size-12 shrink-0 px-0" onClick={() => setQuantity((q) => String(Math.max(step, round(Number(q) - step))))}>
            <Minus className="size-5" aria-hidden />
          </button>
          <Input id="quantity" name="quantity" type="number" inputMode="decimal" step={step} min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="text-center text-[22px] font-medium tabular" />
          <button type="button" aria-label={t("portion.more")} className="btn btn-secondary btn-lg size-12 shrink-0 px-0" onClick={() => setQuantity((q) => String(round(Number(q) + step)))}>
            <Plus className="size-5" aria-hidden />
          </button>
        </div>
      </Field>
      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <button key={p} type="button" aria-pressed={Number(quantity) === p} className="chip tabular" onClick={() => setQuantity(String(p))}>
            {p}
            {unit === "serving" ? "×" : ` ${unitShort(unit)}`}
          </button>
        ))}
      </div>

      <Field label={t("portion.meal")} htmlFor="slot">
        <Select id="slot" name="slot" defaultValue={slot}>
          {SLOT_ORDER.map((s) => (
            <option key={s} value={s}>
              {t(`slot.${s}`)}
            </option>
          ))}
        </Select>
      </Field>

      <div className="card tabular">
        {preview ? (
          <>
            <p className="t-label">
              {preview.gramsTotal} {t("unit.g")} {preview.energyOrigin === "computed_4_4_9" ? `· ${t("portion.computed")}` : ""}
            </p>
            <div className="mt-3 grid grid-cols-4 gap-2 text-center">
              <Stat label={t("unit.kcal")} v={preview.amounts.kcal} color={MACRO_COLOR.energy} />
              <Stat label={t("macro.protein")} v={preview.amounts.proteinG} unit={t("unit.g")} color={MACRO_COLOR.protein} />
              <Stat label={t("macro.carbs")} v={preview.amounts.carbsG} unit={t("unit.g")} color={MACRO_COLOR.carbs} />
              <Stat label={t("macro.fat")} v={preview.amounts.fatG} unit={t("unit.g")} color={MACRO_COLOR.fat} />
            </div>
          </>
        ) : (
          <p className="text-[16px]">{t("portion.enterAmount")}</p>
        )}
      </div>

      <Field label={t("portion.noteOptional")} htmlFor="note">
        <Input id="note" name="note" defaultValue={entry?.note ?? ""} maxLength={200} placeholder={t("portion.notePlaceholder")} />
      </Field>

      {state.message ? (
        <p role="alert" className="field-error">
          {tr(state.message)}
        </p>
      ) : null}
      <Button type="submit" size="lg" full disabled={pending || !preview}>
        {pending ? t("common.saving") : entry ? t("portion.saveChanges") : t("portion.addToDiary")}
      </Button>
    </form>
  );
}

function Stat({ label, v, unit = "", color }: { label: string; v: number | null; unit?: string; color: string }) {
  return (
    <div className="rounded-panel border-t-2 bg-surface-raised py-2" style={{ borderColor: color }}>
      <p className="text-[22px] font-medium leading-tight">
        {v === null ? "–" : Math.round(v)}
        {v === null ? "" : unit}
      </p>
      <p className="mt-0.5 text-[13px] font-medium text-fg-muted">{label}</p>
    </div>
  );
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
