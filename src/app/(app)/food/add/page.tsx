import type { Metadata } from "next";
import Link from "next/link";
import { Barcode, Search, Star } from "lucide-react";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { foodDisplayName, foodSecondaryName } from "@/features/nutrition/domain/display";
import type { MealSlot } from "@/features/nutrition/domain/entry";
import { num } from "@/features/nutrition/domain/nutrients";
import { importOffProductAction, searchOffProducts, toggleFavoriteAction, useOffCandidateAction } from "@/features/nutrition/server/actions";
import { findByBarcode, listFavoriteFoods, listRecentFoods, searchCatalog, type FoodListItem } from "@/features/nutrition/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { isLocalDate, todayLocal } from "@/lib/dates/local-date";
import { getI18n, type I18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("add.title") };
}

export default async function AddFoodPage({ searchParams }: PageProps<"/food/add">) {
  const session = await requireUserPage();
  const [i18n, profile] = await Promise.all([getI18n(), getProfile(session.userId)]);
  const { t } = i18n;
  const sp = await searchParams;
  const date = typeof sp.date === "string" && isLocalDate(sp.date) ? sp.date : todayLocal(profile?.timezone ?? "Europe/Vienna");
  const slot = (["breakfast", "lunch", "dinner", "snack"].includes(String(sp.slot)) ? String(sp.slot) : "snack") as MealSlot;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const useOff = sp.off === "1";
  const error = typeof sp.error === "string" ? sp.error : null;

  const barcodeQuery = /^\d{8,14}$/.test(q) ? q : null;
  const [local, recent, favorites, off, cachedBarcode] = await Promise.all([
    q ? searchCatalog(session.userId, q, 30) : Promise.resolve([]),
    q ? Promise.resolve([]) : listRecentFoods(session.userId, 12),
    q ? Promise.resolve([]) : listFavoriteFoods(session.userId, 30),
    q && useOff ? searchOffProducts(q) : Promise.resolve(null),
    barcodeQuery ? findByBarcode(barcodeQuery, session.userId) : Promise.resolve(null),
  ]);
  const back = `/food/add?date=${date}&slot=${slot}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <Screen title={t("add.title")} subtitle={`${t(`slot.${slot}`)} · ${date}`}>
      <form method="get" action="/food/add" className="flex gap-2">
        <input type="hidden" name="date" value={date} />
        <input type="hidden" name="slot" value={slot} />
        <Input name="q" defaultValue={q} placeholder={t("add.searchPlaceholder")} autoFocus={!q} enterKeyHint="search" aria-label={t("add.searchLabel")} />
        <Button type="submit" variant="secondary" size="lg" aria-label={t("common.search")} className="size-12 shrink-0 px-0">
          <Search className="size-5" aria-hidden />
        </Button>
      </form>

      {error ? (
        <p role="alert" className="field-error px-2">
          {error}
        </p>
      ) : null}

      {barcodeQuery ? (
        <Card>
          <CardTitle className="flex items-center gap-2">
            <Barcode className="size-5" aria-hidden /> {t("add.barcode", { code: barcodeQuery })}
          </CardTitle>
          {cachedBarcode ? (
            <FoodRow food={cachedBarcode} date={date} slot={slot} back={back} i18n={i18n} />
          ) : (
            <form action={importOffProductAction} className="mt-3">
              <input type="hidden" name="barcode" value={barcodeQuery} />
              <input type="hidden" name="date" value={date} />
              <input type="hidden" name="slot" value={slot} />
              <Button type="submit" variant="secondary" full>
                {t("add.lookupOff")}
              </Button>
            </form>
          )}
        </Card>
      ) : null}

      {q ? (
        <>
          <Card className="p-0">
            <div className="px-4 pt-4 pb-1">
              <CardTitle>{t("add.generic")}</CardTitle>
            </div>
            {local.length ? (
              <ul className="divide-y divide-border">
                {local.map((f) => (
                  <li key={f.id}>
                    <FoodRow food={f} date={date} slot={slot} back={back} i18n={i18n} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 pb-4 text-[16px]">{t("add.noMatch")}</p>
            )}
          </Card>

          <Card className="p-0">
            <div className="px-4 pt-4 pb-2">
              <CardTitle>{t("add.branded")}</CardTitle>
              <CardHint className="mt-1">{t("add.brandedHint")}</CardHint>
            </div>
            {!useOff ? (
              <div className="px-4 pb-4">
                <Link href={`/food/add?date=${date}&slot=${slot}&q=${encodeURIComponent(q)}&off=1`} className="btn btn-secondary w-full">
                  <span className="truncate">{t("add.searchOff", { query: q })}</span>
                </Link>
              </div>
            ) : off?.error ? (
              <p className="field-error px-4 pb-4">{off.error}</p>
            ) : off && off.results.length ? (
              <ul className="divide-y divide-border">
                {off.results.map((c) => (
                  <li key={c.sourceId}>
                    <form action={useOffCandidateAction} className="row-link flex min-h-14 items-center gap-3 px-4 py-2.5">
                      <input type="hidden" name="candidate" value={JSON.stringify(c)} />
                      <input type="hidden" name="date" value={date} />
                      <input type="hidden" name="slot" value={slot} />
                      <button type="submit" className="min-h-11 min-w-0 flex-1 text-start">
                        <p className="truncate text-[16px]">{c.name}</p>
                        <p className="truncate text-[13px] text-fg-muted">{[c.brand, (c.rawPayload as { quantity?: string })?.quantity].filter(Boolean).join(" · ")}</p>
                      </button>
                      <Per100 kcal={c.per100.kcal} protein={c.per100.proteinG} basis={c.basis} i18n={i18n} />
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 pb-4 text-[16px]">{t("add.nothingOff")}</p>
            )}
          </Card>
        </>
      ) : (
        <>
          {favorites.length ? (
            <Card className="p-0">
              <div className="px-4 pt-4 pb-1">
                <CardTitle>{t("add.favorites")}</CardTitle>
              </div>
              <ul className="divide-y divide-border">
                {favorites.map((f) => (
                  <li key={f.id}>
                    <FoodRow food={f} date={date} slot={slot} back={back} i18n={i18n} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          <Card className="p-0">
            <div className="px-4 pt-4 pb-1">
              <CardTitle>{t("add.recent")}</CardTitle>
            </div>
            {recent.length ? (
              <ul className="divide-y divide-border">
                {recent.map((f) => (
                  <li key={f.id}>
                    <FoodRow food={f} date={date} slot={slot} back={back} i18n={i18n} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 pb-4 text-[16px]">{t("add.recentEmpty")}</p>
            )}
          </Card>
        </>
      )}

      <p className="text-center">
        <Link href={`/food/custom/new?date=${date}&slot=${slot}`} className="btn btn-quiet">
          {t("add.fromLabel")}
        </Link>
      </p>
    </Screen>
  );
}

function FoodRow({ food, date, slot, back, i18n }: { food: FoodListItem; date: string; slot: MealSlot; back: string; i18n: I18n }) {
  const { t, locale } = i18n;
  const secondary = foodSecondaryName(food, locale) ?? food.category ?? "";
  return (
    <div className="flex min-h-14 items-center gap-2 py-1.5 ps-4 pe-2">
      <Link href={`/food/add/${food.id}?date=${date}&slot=${slot}`} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center">
        <p className="truncate text-[16px]">
          {foodDisplayName(food, locale)}
          {food.brand ? <span className="text-fg-muted"> · {food.brand}</span> : null}
        </p>
        <p className="truncate text-[13px] text-fg-muted">{secondary}</p>
      </Link>
      <Per100 kcal={num(food.kcal)} protein={num(food.proteinG)} basis={food.basis} i18n={i18n} />
      <form action={toggleFavoriteAction}>
        <input type="hidden" name="foodItemId" value={food.id} />
        <input type="hidden" name="back" value={back} />
        <button type="submit" aria-label={food.isFavorite ? t("add.removeFavorite") : t("add.addFavorite")} aria-pressed={food.isFavorite} className="flex size-11 items-center justify-center rounded-full text-fg-muted hover:text-fg">
          <Star className={food.isFavorite ? "size-5 fill-fg text-fg" : "size-5"} aria-hidden />
        </button>
      </form>
    </div>
  );
}

function Per100({ kcal, protein, basis, i18n }: { kcal: number | null; protein: number | null; basis: string; i18n: I18n }) {
  const { t } = i18n;
  return (
    <div className="shrink-0 text-end text-[13px] text-fg-muted tabular">
      <p className="text-[14px] font-medium text-fg">
        {kcal === null ? "–" : Math.round(kcal)} {t("unit.kcal")}
      </p>
      <p>
        {protein === null ? "–" : Math.round(protein)} {t("add.per100", { unit: basis === "per_100ml" ? t("unit.ml") : t("unit.g") })}
      </p>
    </div>
  );
}
