import type { Metadata } from "next";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { SLOT_LABELS, SLOT_ORDER } from "@/features/nutrition/domain/entry";
import { deleteSavedMealAction, logSavedMealAction, saveSlotAsMealAction } from "@/features/nutrition/server/actions";
import { listSavedMeals } from "@/features/nutrition/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";
import { todayLocal } from "@/lib/dates/local-date";

export const metadata: Metadata = { title: "Saved meals" };

export default async function MealsPage() {
  const session = await requireOwnerPage();
  const [meals, profile] = await Promise.all([listSavedMeals(session.userId), getProfile(session.userId)]);
  const today = todayLocal(profile?.timezone ?? "Europe/Vienna");

  return (
    <Screen title="Saved meals & shakes">
      {meals.map((m) => (
        <Card key={m.id}>
          <CardTitle>{m.name}</CardTitle>
          <CardHint className="mt-0.5 tabular">
            {m.totals.kcal === null ? "–" : Math.round(m.totals.kcal)} kcal · P {Math.round(m.totals.proteinG ?? 0)} g · C {Math.round(m.totals.carbsG ?? 0)} g · F {Math.round(m.totals.fatG ?? 0)} g
          </CardHint>
          <ul className="mt-2 text-[13px] text-fg-muted">
            {m.items.map((it) => (
              <li key={it.id}>
                {it.unit === "serving" ? `${Number(it.quantity)} × ${it.servingLabel ?? "serving"}` : `${Number(it.quantity)} ${it.unit}`} {it.food.name}
              </li>
            ))}
          </ul>
          <form action={logSavedMealAction} className="mt-3 grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            <input type="hidden" name="mealId" value={m.id} />
            <Field label="Day" htmlFor={`date-${m.id}`}>
              <Input id={`date-${m.id}`} name="date" type="date" defaultValue={today} />
            </Field>
            <Field label="Meal" htmlFor={`slot-${m.id}`}>
              <Select id={`slot-${m.id}`} name="slot" defaultValue={m.defaultSlot ?? "snack"}>
                {SLOT_ORDER.map((s) => (
                  <option key={s} value={s}>{SLOT_LABELS[s]}</option>
                ))}
              </Select>
            </Field>
            <Button type="submit">Log</Button>
          </form>
          <form action={deleteSavedMealAction} className="mt-1">
            <input type="hidden" name="mealId" value={m.id} />
            <Button type="submit" variant="ghost" size="sm" className="text-danger">Delete</Button>
          </form>
        </Card>
      ))}

      <Card>
        <CardTitle>Save a meal from the diary</CardTitle>
        <CardHint className="mt-1">Turns everything logged in one meal slot of a day into a reusable template.</CardHint>
        <form action={saveSlotAsMealAction} className="mt-3 flex flex-col gap-3">
          <Field label="Name" htmlFor="name">
            <Input id="name" name="name" required minLength={2} maxLength={80} placeholder="e.g. Post-workout shake" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Day" htmlFor="save-date">
              <Input id="save-date" name="date" type="date" defaultValue={today} required />
            </Field>
            <Field label="Meal" htmlFor="save-slot">
              <Select id="save-slot" name="slot" defaultValue="breakfast">
                {SLOT_ORDER.map((s) => (
                  <option key={s} value={s}>{SLOT_LABELS[s]}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Button type="submit" variant="secondary" full>Save as meal</Button>
        </form>
      </Card>
    </Screen>
  );
}
