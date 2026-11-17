import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { CardHint } from "@/components/ui/card";
import { PortionForm } from "@/features/nutrition/components/portion-form";
import { foodDisplayName, foodSecondaryName } from "@/features/nutrition/domain/display";
import type { MealSlot } from "@/features/nutrition/domain/entry";
import { num } from "@/features/nutrition/domain/nutrients";
import { getFood } from "@/features/nutrition/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { isLocalDate, todayLocal } from "@/lib/dates/local-date";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("portion.title") };
}

export default async function PortionPage({ params, searchParams }: PageProps<"/food/add/[id]">) {
  const session = await requireUserPage();
  const { t, locale } = await getI18n();
  const { id } = await params;
  const sp = await searchParams;
  const [food, profile] = await Promise.all([getFood(id, session.userId), getProfile(session.userId)]);
  if (!food) notFound();
  const date = typeof sp.date === "string" && isLocalDate(sp.date) ? sp.date : todayLocal(profile?.timezone ?? "Europe/Vienna");
  const slot = (["breakfast", "lunch", "dinner", "snack"].includes(String(sp.slot)) ? String(sp.slot) : "snack") as MealSlot;
  const missing = Object.entries(food.completeness as Record<string, string>)
    .filter(([, v]) => v === "missing")
    .map(([k]) => k);
  const unit = food.basis === "per_100ml" ? t("unit.ml") : t("unit.g");

  return (
    <Screen title={foodDisplayName(food, locale)} subtitle={[food.brand, foodSecondaryName(food, locale), food.category].filter(Boolean).join(" · ") || undefined}>
      <CardHint className="tabular">
        {t("portion.per100", { unit })}: {num(food.kcal) ?? "–"} {t("unit.kcal")} · P {num(food.proteinG) ?? "–"} {t("unit.g")} · C {num(food.carbsG) ?? "–"} {t("unit.g")} · F {num(food.fatG) ?? "–"} {t("unit.g")}
        {food.energyOrigin === "computed_4_4_9" ? ` · ${t("portion.computed")}` : ""}
        {missing.length ? ` · ${t("portion.unknown", { list: missing.join(", ") })}` : ""}
      </CardHint>
      <PortionForm food={{ ...food, name: foodDisplayName(food, locale), servings: food.servings.map((s) => ({ label: s.label, grams: Number(s.grams) })) }} date={date} slot={slot} />
      <CardHint>{t("portion.source", { source: food.attribution ?? food.source })}</CardHint>
    </Screen>
  );
}
