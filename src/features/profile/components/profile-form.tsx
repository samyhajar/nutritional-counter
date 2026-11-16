"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { initialActionState } from "@/features/profile/action-state";
import { saveProfileAction } from "@/features/profile/server/actions";

export interface ProfileFormValues {
  displayName?: string | null;
  heightCm?: string | null;
  birthDate?: string | null;
  sexForFormula?: "female" | "male" | null;
  activityLevel?: "sedentary" | "light" | "moderate" | "active" | null;
  rateGoal?: string | null;
  weightKg?: string | null;
}

interface ProfileFormProps {
  intent: "onboarding" | "settings";
  defaults: ProfileFormValues;
  submitLabel: string;
}

export function ProfileForm({ intent, defaults, submitLabel }: ProfileFormProps) {
  const [state, action, pending] = useActionState(saveProfileAction, initialActionState);
  const errors = state.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="intent" value={intent} />

      <Field label="Name (optional)" htmlFor="displayName" error={errors.displayName}>
        <Input id="displayName" name="displayName" defaultValue={defaults.displayName ?? ""} autoComplete="given-name" />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Height (cm)" htmlFor="heightCm" error={errors.heightCm}>
          <Input id="heightCm" name="heightCm" type="number" inputMode="decimal" step="0.5" min={100} max={250} required defaultValue={defaults.heightCm ?? "177"} />
        </Field>
        <Field label="Weight today (kg)" htmlFor="weightKg" error={errors.weightKg} hint={intent === "settings" ? "Leave empty to keep" : undefined}>
          <Input id="weightKg" name="weightKg" type="number" inputMode="decimal" step="0.1" min={30} max={300} defaultValue={defaults.weightKg ?? (intent === "onboarding" ? "70" : "")} />
        </Field>
      </div>

      <Field label="Birth date" htmlFor="birthDate" error={errors.birthDate} hint="Used only for the calorie estimate.">
        <Input id="birthDate" name="birthDate" type="date" required defaultValue={defaults.birthDate ?? ""} />
      </Field>

      <Field label="Formula basis" htmlFor="sexForFormula" error={errors.sexForFormula} hint="The Mifflin-St Jeor estimate has two variants; pick the one that fits you.">
        <Select id="sexForFormula" name="sexForFormula" required defaultValue={defaults.sexForFormula ?? "male"}>
          <option value="male">Male formula</option>
          <option value="female">Female formula</option>
        </Select>
      </Field>

      <Field label="Typical activity" htmlFor="activityLevel" error={errors.activityLevel}>
        <Select id="activityLevel" name="activityLevel" required defaultValue={defaults.activityLevel ?? "moderate"}>
          <option value="sedentary">Mostly sitting, little exercise (×1.2)</option>
          <option value="light">Light activity, 1–3 sessions/week (×1.375)</option>
          <option value="moderate">Moderate, 3–5 sessions/week (×1.55)</option>
          <option value="active">Very active, hard training most days (×1.725)</option>
        </Select>
      </Field>

      <Field label="Goal pace" htmlFor="rateGoal" error={errors.rateGoal} hint="Conservative by design. You can edit the numbers next.">
        <Select id="rateGoal" name="rateGoal" required defaultValue={defaults.rateGoal ?? "recomposition"}>
          <option value="recomposition">Recomposition: build muscle, trim fat (≈ +50 kcal)</option>
          <option value="lean_gain">Lean gain (≈ +200 kcal)</option>
          <option value="maintain">Maintain (±0)</option>
          <option value="gentle_loss">Gentle loss (≈ −250 kcal)</option>
        </Select>
      </Field>

      {state.message && !state.errors ? <p className="text-[13px] text-accent">{state.message}</p> : null}
      {errors.form ? <p role="alert" className="text-[13px] text-danger">{errors.form}</p> : null}

      <Button type="submit" size="lg" full disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
