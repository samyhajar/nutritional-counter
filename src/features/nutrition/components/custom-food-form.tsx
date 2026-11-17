"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { initialActionState } from "@/features/profile/action-state";
import { useI18n } from "@/lib/i18n/client";

import { createCustomFoodAction } from "../server/actions";

export function CustomFoodForm({ date, slot }: { date: string; slot: string }) {
  const { t, tr } = useI18n();
  const [state, action, pending] = useActionState(createCustomFoodAction, initialActionState);
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="slot" value={slot} />
      <Field label={t("common.name")} htmlFor="name" error={tr(e.name)}>
        <Input id="name" name="name" required placeholder={t("custom.namePlaceholder")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("custom.brand")} htmlFor="brand">
          <Input id="brand" name="brand" />
        </Field>
        <Field label={t("custom.valuesPer")} htmlFor="basis">
          <Select id="basis" name="basis" defaultValue="per_100g">
            <option value="per_100g">100 {t("unit.g")}</option>
            <option value="per_100ml">100 {t("unit.ml")}</option>
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("custom.energy")} htmlFor="kcal" error={tr(e.kcal)}>
          <Input id="kcal" name="kcal" type="number" inputMode="decimal" step="1" min={0} required />
        </Field>
        <Field label={t("goals.protein")} htmlFor="proteinG" error={tr(e.proteinG)}>
          <Input id="proteinG" name="proteinG" type="number" inputMode="decimal" step="0.1" min={0} required />
        </Field>
        <Field label={t("goals.carbs")} htmlFor="carbsG" error={tr(e.carbsG)}>
          <Input id="carbsG" name="carbsG" type="number" inputMode="decimal" step="0.1" min={0} required />
        </Field>
        <Field label={t("goals.fat")} htmlFor="fatG" error={tr(e.fatG)}>
          <Input id="fatG" name="fatG" type="number" inputMode="decimal" step="0.1" min={0} required />
        </Field>
        <Field label={t("custom.sugars")} htmlFor="sugarG">
          <Input id="sugarG" name="sugarG" type="number" inputMode="decimal" step="0.1" min={0} />
        </Field>
        <Field label={t("custom.saturates")} htmlFor="satFatG">
          <Input id="satFatG" name="satFatG" type="number" inputMode="decimal" step="0.1" min={0} />
        </Field>
        <Field label={t("custom.fibre")} htmlFor="fiberG">
          <Input id="fiberG" name="fiberG" type="number" inputMode="decimal" step="0.1" min={0} />
        </Field>
        <Field label={t("custom.salt")} htmlFor="saltG">
          <Input id="saltG" name="saltG" type="number" inputMode="decimal" step="0.01" min={0} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("custom.servingName")} htmlFor="servingLabel">
          <Input id="servingLabel" name="servingLabel" placeholder={t("custom.servingPlaceholder")} />
        </Field>
        <Field label={t("custom.servingWeight")} htmlFor="servingGrams">
          <Input id="servingGrams" name="servingGrams" type="number" inputMode="decimal" step="1" min={1} placeholder="30" />
        </Field>
      </div>
      {e.form ? (
        <p role="alert" className="text-[13px] text-danger">
          {tr(e.form)}
        </p>
      ) : null}
      <Button type="submit" size="lg" full disabled={pending}>
        {pending ? t("common.saving") : t("custom.submit")}
      </Button>
    </form>
  );
}
