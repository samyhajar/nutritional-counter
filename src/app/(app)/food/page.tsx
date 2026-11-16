import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { MacroSummary } from "@/features/nutrition/components/macro-summary";
import { SLOT_LABELS, SLOT_ORDER, type MealSlot } from "@/features/nutrition/domain/entry";
import { copyPreviousDayAction, logSavedMealAction } from "@/features/nutrition/server/actions";
import { getDay, listSavedMeals } from "@/features/nutrition/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";
import { addLocalDays, isLocalDate, todayLocal } from "@/lib/dates/local-date";

export const metadata: Metadata = { title: "Food" };

export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const session = await requireOwnerPage();
  const profile = await getProfile(session.userId);
  const today = todayLocal(profile?.timezone ?? "Europe/Vienna");
  const sp = await searchParams;
  const requested = typeof sp.date === "string" ? sp.date : today;
  const date = isLocalDate(requested) ? requested : today;
  const [day, meals] = await Promise.all([getDay(session.userId, date), listSavedMeals(session.userId)]);
  const d = new Date(`${date}T12:00:00`);
  const label = date === today ? "Today" : date === addLocalDays(today, -1) ? "Yesterday" : format(d, "EEEE");

  return (
    <Screen
      title={label}
      subtitle={format(d, "d MMMM yyyy")}
      action={
        <nav className="flex items-center gap-1" aria-label="Change day">
          <Link href={`/food?date=${addLocalDays(date, -1)}`} aria-label="Previous day" className="flex size-11 items-center justify-center rounded-full border border-border">
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
          <Link href={`/food?date=${addLocalDays(date, 1)}`} aria-label="Next day" className="flex size-11 items-center justify-center rounded-full border border-border">
            <ChevronRight className="size-5" aria-hidden />
          </Link>
        </nav>
      }
    >
      <Card>
        <MacroSummary protein={day.protein} kcal={day.kcal} carbs={day.carbs} fat={day.fat} incomplete={day.totals.incomplete} />
        {day.totals.incomplete.length ? <CardHint className="mt-2">* some entries have no value for this nutrient; the total is a lower bound.</CardHint> : null}
      </Card>

      {SLOT_ORDER.map((slot) => (
        <SlotCard key={slot} slot={slot} date={date} entries={day.bySlot[slot]} />
      ))}

      {meals.length ? (
        <Card>
          <div className="flex items-baseline justify-between">
            <CardTitle>Saved meals & shakes</CardTitle>
            <Link href="/food/meals" className="text-[13px] text-accent">Manage</Link>
          </div>
          <ul className="mt-2 flex flex-col divide-y divide-border">
            {meals.slice(0, 6).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">{m.name}</p>
                  <p className="text-[12px] text-fg-muted tabular">
                    {m.totals.kcal === null ? "–" : Math.round(m.totals.kcal)} kcal · P {m.totals.proteinG === null ? "–" : Math.round(m.totals.proteinG)} g
                  </p>
                </div>
                <form action={logSavedMealAction} className="flex items-center gap-1">
                  <input type="hidden" name="mealId" value={m.id} />
                  <input type="hidden" name="date" value={date} />
                  <input type="hidden" name="slot" value={m.defaultSlot ?? "snack"} />
                  <button type="submit" className="min-h-9 rounded-full border border-accent px-3 text-[13px] font-medium text-accent">
                    Log
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {day.entries.length === 0 ? (
        <form action={copyPreviousDayAction}>
          <input type="hidden" name="date" value={date} />
          <button type="submit" className="w-full text-center text-[13px] text-accent">
            Copy everything from the previous day
          </button>
        </form>
      ) : null}
      <CardHint className="text-center">
        Generic foods: Swiss Food Composition Database V 7.1 (FSVO). Branded products: Open Food Facts (ODbL).
      </CardHint>
    </Screen>
  );
}

function SlotCard({ slot, date, entries }: { slot: MealSlot; date: string; entries: Awaited<ReturnType<typeof getDay>>["entries"] }) {
  const kcal = entries.reduce((sum, e) => sum + (e.amounts.kcal ?? 0), 0);
  const protein = entries.reduce((sum, e) => sum + (e.amounts.proteinG ?? 0), 0);
  return (
    <Card className="p-0">
      <div className="flex items-center justify-between px-4 pt-3 pb-1">
        <div>
          <CardTitle>{SLOT_LABELS[slot]}</CardTitle>
          {entries.length ? <p className="text-[12px] text-fg-muted tabular">{Math.round(kcal)} kcal · {Math.round(protein)} g protein</p> : null}
        </div>
        <Link href={`/food/add?date=${date}&slot=${slot}`} className="flex min-h-9 items-center gap-1 rounded-full bg-accent px-3 text-[13px] font-semibold text-accent-fg" aria-label={`Add to ${SLOT_LABELS[slot]}`}>
          <Plus className="size-4" aria-hidden /> Add
        </Link>
      </div>
      {entries.length ? (
        <ul className="divide-y divide-border">
          {entries.map((e) => (
            <li key={e.id}>
              <Link href={`/food/entry/${e.id}`} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px]">{e.snapshotName}</p>
                  <p className="text-[12px] text-fg-muted tabular">
                    {e.unit === "serving" ? `${Number(e.quantity)} × ${e.servingLabel ?? "serving"}` : `${Number(e.quantity)} ${e.unit}`}
                    {e.unit !== "g" ? ` · ${Number(e.gramsTotal)} g` : ""}
                    {e.energyOrigin === "computed_4_4_9" ? " · ≈" : ""}
                  </p>
                </div>
                <div className="text-right tabular">
                  <p className="text-[14px] font-medium">{e.amounts.kcal === null ? "–" : Math.round(e.amounts.kcal)} kcal</p>
                  <p className="text-[12px] text-fg-muted">{e.amounts.proteinG === null ? "–" : Math.round(e.amounts.proteinG)} g P</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 pb-3 text-[13px] text-fg-muted">Nothing logged.</p>
      )}
    </Card>
  );
}
