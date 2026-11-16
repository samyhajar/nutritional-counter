"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { initialActionState } from "@/features/profile/action-state";
import { saveGoalsAction } from "@/features/profile/server/actions";

export interface GoalsFormDefaults {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  method: "manual" | "mifflin_st_jeor";
  estimateInputs?: unknown;
}

interface GoalsFormProps {
  intent: "onboarding" | "settings";
  defaults: GoalsFormDefaults;
  submitLabel: string;
}

export function GoalsForm({ intent, defaults, submitLabel }: GoalsFormProps) {
  const [state, action, pending] = useActionState(saveGoalsAction, initialActionState);
  const errors = state.errors ?? {};
  const [values, setValues] = useState({
    kcal: defaults.kcal,
    proteinG: defaults.proteinG,
    carbsG: defaults.carbsG,
    fatG: defaults.fatG,
  });
  const macroKcal = values.proteinG * 4 + values.carbsG * 4 + values.fatG * 9;
  const diff = Math.round(macroKcal - values.kcal);

  function update(key: keyof typeof values, raw: string) {
    const n = Number(raw);
    setValues((v) => ({ ...v, [key]: Number.isFinite(n) ? n : 0 }));
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="method" value={defaults.method} />
      {defaults.estimateInputs ? (
        <input type="hidden" name="estimateInputs" value={JSON.stringify(defaults.estimateInputs)} />
      ) : null}

      <Field label="Energy (kcal/day)" htmlFor="kcal" error={errors.kcal}>
        <Input id="kcal" name="kcal" type="number" inputMode="numeric" step={10} min={800} max={8000} required value={values.kcal} onChange={(e) => update("kcal", e.target.value)} className="tabular" />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Protein (g)" htmlFor="proteinG" error={errors.proteinG}>
          <Input id="proteinG" name="proteinG" type="number" inputMode="decimal" step={1} min={0} max={500} required value={values.proteinG} onChange={(e) => update("proteinG", e.target.value)} className="tabular" />
        </Field>
        <Field label="Carbs (g)" htmlFor="carbsG" error={errors.carbsG}>
          <Input id="carbsG" name="carbsG" type="number" inputMode="decimal" step={1} min={0} max={1500} required value={values.carbsG} onChange={(e) => update("carbsG", e.target.value)} className="tabular" />
        </Field>
        <Field label="Fat (g)" htmlFor="fatG" error={errors.fatG}>
          <Input id="fatG" name="fatG" type="number" inputMode="decimal" step={1} min={0} max={500} required value={values.fatG} onChange={(e) => update("fatG", e.target.value)} className="tabular" />
        </Field>
      </div>

      <p className="text-[13px] text-fg-muted tabular">
        Macros add up to ≈ {Math.round(macroKcal)} kcal using 4/4/9
        {Math.abs(diff) > 50 ? (
          <>
            , which is {Math.abs(diff)} kcal {diff > 0 ? "above" : "below"} your energy target. That is fine as a rough
            plan; label calories rarely match 4/4/9 exactly.
          </>
        ) : (
          "."
        )}
      </p>

      {state.message && !state.errors ? <p className="text-[13px] text-accent">{state.message}</p> : null}
      {state.message && state.errors ? <p role="alert" className="text-[13px] text-danger">{state.message}</p> : null}

      <Button type="submit" size="lg" full disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
