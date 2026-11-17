import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { MacroSummary } from "@/features/nutrition/components/macro-summary";
import { SLOT_ORDER, type MealSlot } from "@/features/nutrition/domain/entry";
import { copyPreviousDayAction, logSavedMealAction } from "@/features/nutrition/server/actions";
import { getDay, listSavedMeals } from "@/features/nutrition/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { addLocalDays, isLocalDate, todayLocal } from "@/lib/dates/local-date";
import { getI18n, type I18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("food.title") };
}

export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const session = await requireUserPage();
  const [i18n, profile] = await Promise.all([getI18n(), getProfile(session.userId)]);
  const { t, dateLocale } = i18n;
  const today = todayLocal(profile?.timezone ?? "Europe/Vienna");
  const sp = await searchParams;
  const requested = typeof sp.date === "string" ? sp.date : today;
  const date = isLocalDate(requested) ? requested : today;
  const [day, meals] = await Promise.all([getDay(session.userId, date), listSavedMeals(session.userId)]);
  const d = new Date(`${date}T12:00:00`);
  const label = date === today ? t("common.today") : date === addLocalDays(today, -1) ? t("common.yesterday") : format(d, "EEEE", { locale: dateLocale });

  return (
    <Screen
      title={label}
      subtitle={format(d, "d MMMM yyyy", { locale: dateLocale })}
      action={
        <nav className="flex items-center gap-1" aria-label={t("common.changeDay")}>
          <Link href={`/food?date=${addLocalDays(date, -1)}`} aria-label={t("common.previousDay")} className="flex size-11 items-center justify-center rounded-full border border-border">
            <ChevronLeft className="size-5 rtl:-scale-x-100" aria-hidden />
          </Link>
          <Link href={`/food?date=${addLocalDays(date, 1)}`} aria-label={t("common.nextDay")} className="flex size-11 items-center justify-center rounded-full border border-border">
            <ChevronRight className="size-5 rtl:-scale-x-100" aria-hidden />
          </Link>
        </nav>
      }
    >
      <Card>
        <MacroSummary protein={day.protein} kcal={day.kcal} carbs={day.carbs} fat={day.fat} incomplete={day.totals.incomplete} />
        {day.totals.incomplete.length ? <CardHint className="mt-2">{t("macro.incompleteHint")}</CardHint> : null}
      </Card>

      {SLOT_ORDER.map((slot) => (
        <SlotCard key={slot} slot={slot} date={date} entries={day.bySlot[slot]} i18n={i18n} />
      ))}

      {meals.length ? (
        <Card>
          <div className="flex items-baseline justify-between">
            <CardTitle>{t("food.savedMeals")}</CardTitle>
            <Link href="/food/meals" className="text-[13px] text-accent">
              {t("common.manage")}
            </Link>
          </div>
          <ul className="mt-2 flex flex-col divide-y divide-border">
            {meals.slice(0, 6).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">{m.name}</p>
                  <p className="text-[12px] text-fg-muted tabular">
                    {m.totals.kcal === null ? "–" : Math.round(m.totals.kcal)} {t("unit.kcal")} · P {m.totals.proteinG === null ? "–" : Math.round(m.totals.proteinG)} {t("unit.g")}
                  </p>
                </div>
                <form action={logSavedMealAction} className="flex items-center gap-1">
                  <input type="hidden" name="mealId" value={m.id} />
                  <input type="hidden" name="date" value={date} />
                  <input type="hidden" name="slot" value={m.defaultSlot ?? "snack"} />
                  <button type="submit" className="min-h-9 rounded-full border border-accent px-3 text-[13px] font-medium text-accent">
                    {t("common.log")}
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
            {t("food.copyPrevious")}
          </button>
        </form>
      ) : null}
      <CardHint className="text-center">{t("food.sources")}</CardHint>
    </Screen>
  );
}

function SlotCard({ slot, date, entries, i18n }: { slot: MealSlot; date: string; entries: Awaited<ReturnType<typeof getDay>>["entries"]; i18n: I18n }) {
  const { t } = i18n;
  const kcal = entries.reduce((sum, e) => sum + (e.amounts.kcal ?? 0), 0);
  const protein = entries.reduce((sum, e) => sum + (e.amounts.proteinG ?? 0), 0);
  const slotLabel = t(`slot.${slot}`);
  return (
    <Card className="p-0">
      <div className="flex items-center justify-between px-4 pt-3 pb-1">
        <div>
          <CardTitle>{slotLabel}</CardTitle>
          {entries.length ? (
            <p className="text-[12px] text-fg-muted tabular">
              {Math.round(kcal)} {t("unit.kcal")} · {Math.round(protein)} {t("food.gProtein")}
            </p>
          ) : null}
        </div>
        <Link href={`/food/add?date=${date}&slot=${slot}`} className="flex min-h-9 items-center gap-1 rounded-full bg-accent px-3 text-[13px] font-semibold text-accent-fg" aria-label={t("food.addTo", { slot: slotLabel })}>
          <Plus className="size-4" aria-hidden /> {t("common.add")}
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
                    {e.unit === "serving" ? `${Number(e.quantity)} × ${e.servingLabel ?? t("food.serving")}` : `${Number(e.quantity)} ${e.unit === "g" ? t("unit.g") : t("unit.ml")}`}
                    {e.unit !== "g" ? ` · ${Number(e.gramsTotal)} ${t("unit.g")}` : ""}
                    {e.energyOrigin === "computed_4_4_9" ? " · ≈" : ""}
                  </p>
                </div>
                <div className="text-end tabular">
                  <p className="text-[14px] font-medium">
                    {e.amounts.kcal === null ? "–" : Math.round(e.amounts.kcal)} {t("unit.kcal")}
                  </p>
                  <p className="text-[12px] text-fg-muted">
                    {e.amounts.proteinG === null ? "–" : Math.round(e.amounts.proteinG)} {t("food.gP")}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 pb-3 text-[13px] text-fg-muted">{t("food.nothingLogged")}</p>
      )}
    </Card>
  );
}
