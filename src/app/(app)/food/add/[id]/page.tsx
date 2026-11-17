import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { CardHint } from "@/components/ui/card";
import { PortionForm } from "@/features/nutrition/components/portion-form";
import type { MealSlot } from "@/features/nutrition/domain/entry";
import { num } from "@/features/nutrition/domain/nutrients";
import { getFood } from "@/features/nutrition/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { isLocalDate, todayLocal } from "@/lib/dates/local-date";

export const metadata: Metadata = { title: "Portion" };

export default async function PortionPage({ params, searchParams }: PageProps<"/food/add/[id]">) {
  const session = await requireUserPage();
  const { id } = await params;
  const sp = await searchParams;
  const [food, profile] = await Promise.all([getFood(id, session.userId), getProfile(session.userId)]);
  if (!food) notFound();
  const date = typeof sp.date === "string" && isLocalDate(sp.date) ? sp.date : todayLocal(profile?.timezone ?? "Europe/Vienna");
  const slot = (["breakfast", "lunch", "dinner", "snack"].includes(String(sp.slot)) ? String(sp.slot) : "snack") as MealSlot;
  const missing = Object.entries(food.completeness as Record<string, string>).filter(([, v]) => v === "missing").map(([k]) => k);

  return (
    <Screen title={food.name} subtitle={[food.brand, food.nameDe, food.category].filter(Boolean).join(" · ") || undefined}>
      <CardHint className="tabular">
        Per 100 {food.basis === "per_100ml" ? "ml" : "g"}: {num(food.kcal) ?? "–"} kcal · P {num(food.proteinG) ?? "–"} g · C {num(food.carbsG) ?? "–"} g · F {num(food.fatG) ?? "–"} g
        {food.energyOrigin === "computed_4_4_9" ? " · energy computed from macros" : ""}
        {missing.length ? ` · unknown: ${missing.join(", ")}` : ""}
      </CardHint>
      <PortionForm
        food={{ ...food, servings: food.servings.map((s) => ({ label: s.label, grams: Number(s.grams) })) }}
        date={date}
        slot={slot}
      />
      <CardHint>Source: {food.attribution ?? food.source}</CardHint>
    </Screen>
  );
}
