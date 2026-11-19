"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { initialActionState } from "@/features/profile/action-state";
import { saveProfileAction } from "@/features/profile/server/actions";
import { useI18n } from "@/lib/i18n/client";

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
  const { t, tr } = useI18n();
  const [state, action, pending] = useActionState(saveProfileAction, initialActionState);
  const errors = state.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="intent" value={intent} />

      <Field label={t("profile.nameOptional")} htmlFor="displayName" error={tr(errors.displayName)}>
        <Input id="displayName" name="displayName" defaultValue={defaults.displayName ?? ""} autoComplete="given-name" />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label={t("profile.height")} htmlFor="heightCm" error={tr(errors.heightCm)}>
          <Input id="heightCm" name="heightCm" type="number" inputMode="decimal" step="0.5" min={100} max={250} required defaultValue={defaults.heightCm ?? "177"} />
        </Field>
        <Field label={t("profile.weightToday")} htmlFor="weightKg" error={tr(errors.weightKg)} hint={intent === "settings" ? t("profile.weightKeep") : undefined}>
          <Input id="weightKg" name="weightKg" type="number" inputMode="decimal" step="0.1" min={30} max={300} defaultValue={defaults.weightKg ?? (intent === "onboarding" ? "70" : "")} />
        </Field>
      </div>

      <Field label={t("profile.birthDate")} htmlFor="birthDate" error={tr(errors.birthDate)} hint={t("profile.birthDateHint")}>
        <Input id="birthDate" name="birthDate" type="date" required defaultValue={defaults.birthDate ?? ""} />
      </Field>

      <Field label={t("profile.formula")} htmlFor="sexForFormula" error={tr(errors.sexForFormula)} hint={t("profile.formulaHint")}>
        <Select id="sexForFormula" name="sexForFormula" required defaultValue={defaults.sexForFormula ?? "male"}>
          <option value="male">{t("profile.formulaMale")}</option>
          <option value="female">{t("profile.formulaFemale")}</option>
        </Select>
      </Field>

      <Field label={t("profile.activity")} htmlFor="activityLevel" error={tr(errors.activityLevel)}>
        <Select id="activityLevel" name="activityLevel" required defaultValue={defaults.activityLevel ?? "moderate"}>
          <option value="sedentary">{t("profile.activitySedentary")}</option>
          <option value="light">{t("profile.activityLight")}</option>
          <option value="moderate">{t("profile.activityModerate")}</option>
          <option value="active">{t("profile.activityActive")}</option>
        </Select>
      </Field>

      <Field label={t("profile.pace")} htmlFor="rateGoal" error={tr(errors.rateGoal)} hint={t("profile.paceHint")}>
        <Select id="rateGoal" name="rateGoal" required defaultValue={defaults.rateGoal ?? "recomposition"}>
          <option value="recomposition">{t("profile.paceRecomp")}</option>
          <option value="lean_gain">{t("profile.paceLeanGain")}</option>
          <option value="maintain">{t("profile.paceMaintain")}</option>
          <option value="gentle_loss">{t("profile.paceLoss")}</option>
        </Select>
      </Field>

      {state.message && !state.errors ? <p role="status" className="text-[14px] font-medium text-fg">{tr(state.message)}</p> : null}
      {errors.form ? (
        <p role="alert" className="field-error">
          {tr(errors.form)}
        </p>
      ) : null}

      <Button type="submit" size="lg" full disabled={pending}>
        {pending ? t("common.saving") : submitLabel}
      </Button>
    </form>
  );
}
