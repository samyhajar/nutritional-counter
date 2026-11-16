"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { initialActionState } from "@/features/profile/action-state";

import { createCustomFoodAction } from "../server/actions";

export function CustomFoodForm({ date, slot }: { date: string; slot: string }) {
  const [state, action, pending] = useActionState(createCustomFoodAction, initialActionState);
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="slot" value={slot} />
      <Field label="Name" htmlFor="name" error={e.name}>
        <Input id="name" name="name" required placeholder="Mass gainer chocolate" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Brand (optional)" htmlFor="brand">
          <Input id="brand" name="brand" />
        </Field>
        <Field label="Values per" htmlFor="basis">
          <Select id="basis" name="basis" defaultValue="per_100g">
            <option value="per_100g">100 g</option>
            <option value="per_100ml">100 ml</option>
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Energy (kcal)" htmlFor="kcal" error={e.kcal}><Input id="kcal" name="kcal" type="number" inputMode="decimal" step="1" min={0} required /></Field>
        <Field label="Protein (g)" htmlFor="proteinG" error={e.proteinG}><Input id="proteinG" name="proteinG" type="number" inputMode="decimal" step="0.1" min={0} required /></Field>
        <Field label="Carbohydrates (g)" htmlFor="carbsG" error={e.carbsG}><Input id="carbsG" name="carbsG" type="number" inputMode="decimal" step="0.1" min={0} required /></Field>
        <Field label="Fat (g)" htmlFor="fatG" error={e.fatG}><Input id="fatG" name="fatG" type="number" inputMode="decimal" step="0.1" min={0} required /></Field>
        <Field label="of which sugars (g)" htmlFor="sugarG"><Input id="sugarG" name="sugarG" type="number" inputMode="decimal" step="0.1" min={0} /></Field>
        <Field label="of which saturates (g)" htmlFor="satFatG"><Input id="satFatG" name="satFatG" type="number" inputMode="decimal" step="0.1" min={0} /></Field>
        <Field label="Fibre (g)" htmlFor="fiberG"><Input id="fiberG" name="fiberG" type="number" inputMode="decimal" step="0.1" min={0} /></Field>
        <Field label="Salt (g)" htmlFor="saltG"><Input id="saltG" name="saltG" type="number" inputMode="decimal" step="0.01" min={0} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Serving name (optional)" htmlFor="servingLabel"><Input id="servingLabel" name="servingLabel" placeholder="1 scoop" /></Field>
        <Field label="Serving weight (g)" htmlFor="servingGrams"><Input id="servingGrams" name="servingGrams" type="number" inputMode="decimal" step="1" min={1} placeholder="30" /></Field>
      </div>
      {e.form ? <p role="alert" className="text-[13px] text-danger">{e.form}</p> : null}
      <Button type="submit" size="lg" full disabled={pending}>{pending ? "Saving…" : "Save and choose portion"}</Button>
    </form>
  );
}
