import type { Metadata } from "next";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardText, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { foodDisplayName } from "@/features/nutrition/domain/display";
import { SLOT_ORDER } from "@/features/nutrition/domain/entry";
import { deleteSavedMealAction, logSavedMealAction, saveSlotAsMealAction } from "@/features/nutrition/server/actions";
import { listSavedMeals } from "@/features/nutrition/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { todayLocal } from "@/lib/dates/local-date";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("meals.title") };
}

export default async function MealsPage() {
  const session = await requireUserPage();
  const { t, locale } = await getI18n();
  const [meals, profile] = await Promise.all([listSavedMeals(session.userId), getProfile(session.userId)]);
  const today = todayLocal(profile?.timezone ?? "Europe/Vienna");

  return (
    <Screen title={t("meals.title")}>
      {meals.map((m) => (
        <Card key={m.id}>
          <CardTitle>{m.name}</CardTitle>
          <CardHint className="mt-1 tabular">
            {m.totals.kcal === null ? "–" : Math.round(m.totals.kcal)} {t("unit.kcal")} · P {Math.round(m.totals.proteinG ?? 0)} {t("unit.g")} · C {Math.round(m.totals.carbsG ?? 0)} {t("unit.g")} · F {Math.round(m.totals.fatG ?? 0)} {t("unit.g")}
          </CardHint>
          <ul className="mt-3 flex flex-col gap-1 text-[14px] text-fg-muted">
            {m.items.map((it) => (
              <li key={it.id}>
                {it.unit === "serving" ? `${Number(it.quantity)} × ${it.servingLabel ?? t("food.serving")}` : `${Number(it.quantity)} ${it.unit === "g" ? t("unit.g") : t("unit.ml")}`} {foodDisplayName(it.food, locale)}
              </li>
            ))}
          </ul>
          <form action={logSavedMealAction} className="mt-4 flex flex-col gap-3">
            <input type="hidden" name="mealId" value={m.id} />
            <div className="grid grid-cols-2 gap-3">
            <Field label={t("common.day")} htmlFor={`date-${m.id}`}>
              <Input id={`date-${m.id}`} name="date" type="date" defaultValue={today} />
            </Field>
            <Field label={t("portion.meal")} htmlFor={`slot-${m.id}`}>
              <Select id={`slot-${m.id}`} name="slot" defaultValue={m.defaultSlot ?? "snack"}>
                {SLOT_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {t(`slot.${s}`)}
                  </option>
                ))}
              </Select>
            </Field>
            </div>
            <Button type="submit" full>
              {t("common.log")}
            </Button>
          </form>
          <form action={deleteSavedMealAction} className="mt-2">
            <input type="hidden" name="mealId" value={m.id} />
            <Button type="submit" variant="quiet" className="text-danger">
              {t("common.delete")}
            </Button>
          </form>
        </Card>
      ))}

      <Card>
        <CardTitle>{t("meals.saveFromDiary")}</CardTitle>
        <CardText className="mt-1">{t("meals.saveHint")}</CardText>
        <form action={saveSlotAsMealAction} className="mt-4 flex flex-col gap-4">
          <Field label={t("common.name")} htmlFor="name">
            <Input id="name" name="name" required minLength={2} maxLength={80} placeholder={t("meals.namePlaceholder")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("common.day")} htmlFor="save-date">
              <Input id="save-date" name="date" type="date" defaultValue={today} required />
            </Field>
            <Field label={t("portion.meal")} htmlFor="save-slot">
              <Select id="save-slot" name="slot" defaultValue="breakfast">
                {SLOT_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {t(`slot.${s}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Button type="submit" variant="secondary" full>
            {t("meals.saveAsMeal")}
          </Button>
        </form>
      </Card>
    </Screen>
  );
}
