import "server-only";

import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";

import { getGoalFor } from "@/features/profile/server/queries";
import { getDb } from "@/lib/db/client";
import { foodEntry, foodItem, foodItemStat, foodServing, savedMeal, savedMealItem, type FoodEntry, type FoodItem, type FoodServing, type GoalVersion, type SavedMeal, type SavedMealItem } from "@/lib/db/schema";
import type { LocalDate } from "@/lib/dates/local-date";

import { buildSnapshot, type MealSlot } from "../domain/entry";
import { num, progress, sumAmounts, type Amounts, type GoalProgress, type Totals } from "../domain/nutrients";
import { expandQuery } from "../domain/search-synonyms";

export interface FoodWithServings extends FoodItem {
  servings: FoodServing[];
}

/** A catalog row plus the viewing user's favorite flag. */
export type FoodListItem = FoodItem & { isFavorite: boolean };

/** Shared catalog rows plus the user's own custom foods; never another account's. */
function visibleTo(userId: string) {
  return or(isNull(foodItem.ownerId), eq(foodItem.ownerId, userId));
}

function statJoin(userId: string) {
  return and(eq(foodItemStat.foodItemId, foodItem.id), eq(foodItemStat.userId, userId));
}

export async function getFood(id: string, userId: string): Promise<FoodWithServings | null> {
  const db = getDb();
  const rows = await db.select().from(foodItem).where(and(eq(foodItem.id, id), visibleTo(userId))).limit(1);
  const item = rows[0];
  if (!item) return null;
  const servings = await db.select().from(foodServing).where(eq(foodServing.foodItemId, id)).orderBy(desc(foodServing.isDefault), asc(foodServing.sort));
  return { ...item, servings };
}

/** Local catalog search: every query word (or a synonym of it) must appear in name, German name, synonyms or brand. */
export async function searchCatalog(userId: string, query: string, limit = 30): Promise<FoodListItem[]> {
  const groups = expandQuery(query);
  if (groups.length === 0) return [];
  const db = getDb();
  const haystack = sql`coalesce(${foodItem.name},'') || ' ' || coalesce(${foodItem.nameDe},'') || ' ' || coalesce(${foodItem.synonyms},'') || ' ' || coalesce(${foodItem.brand},'')`;
  const clean = (w: string) => w.replace(/[%_]/g, "");
  const conditions = groups.map((alts) => or(...alts.map((w) => ilike(haystack, `%${clean(w)}%`)))!);
  const first = clean(groups[0]![0]!);
  const rows = await db
    .select({ item: foodItem, isFavorite: foodItemStat.isFavorite })
    .from(foodItem)
    .leftJoin(foodItemStat, statJoin(userId))
    .where(and(eq(foodItem.isArchived, false), visibleTo(userId), ...conditions))
    .orderBy(
      // Names that start with the query first, then foods this user logs often, then shorter names.
      sql`CASE WHEN ${foodItem.name} ILIKE ${`${first}%`} OR ${foodItem.nameDe} ILIKE ${`${first}%`} THEN 0 ELSE 1 END`,
      desc(sql`coalesce(${foodItemStat.useCount}, 0)`),
      sql`length(${foodItem.name})`,
    )
    .limit(limit);
  return rows.map((r) => ({ ...r.item, isFavorite: r.isFavorite ?? false }));
}

export async function listRecentFoods(userId: string, limit = 12): Promise<FoodListItem[]> {
  const rows = await getDb()
    .select({ item: foodItem, isFavorite: foodItemStat.isFavorite })
    .from(foodItem)
    .innerJoin(foodItemStat, statJoin(userId))
    .where(and(eq(foodItem.isArchived, false), visibleTo(userId), sql`${foodItemStat.lastUsedAt} IS NOT NULL`))
    .orderBy(desc(foodItemStat.lastUsedAt))
    .limit(limit);
  return rows.map((r) => ({ ...r.item, isFavorite: r.isFavorite }));
}

export async function listFavoriteFoods(userId: string, limit = 30): Promise<FoodListItem[]> {
  const rows = await getDb()
    .select({ item: foodItem })
    .from(foodItem)
    .innerJoin(foodItemStat, statJoin(userId))
    .where(and(eq(foodItem.isArchived, false), visibleTo(userId), eq(foodItemStat.isFavorite, true)))
    .orderBy(asc(foodItem.name))
    .limit(limit);
  return rows.map((r) => ({ ...r.item, isFavorite: true }));
}

export async function findByBarcode(barcode: string, userId: string): Promise<FoodListItem | null> {
  const rows = await getDb()
    .select({ item: foodItem, isFavorite: foodItemStat.isFavorite })
    .from(foodItem)
    .leftJoin(foodItemStat, statJoin(userId))
    .where(and(eq(foodItem.barcode, barcode), visibleTo(userId)))
    .limit(1);
  const r = rows[0];
  return r ? { ...r.item, isFavorite: r.isFavorite ?? false } : null;
}

export interface EntryWithAmounts extends FoodEntry {
  amounts: Amounts;
}

export interface DaySummary {
  date: LocalDate;
  entries: EntryWithAmounts[];
  bySlot: Record<MealSlot, EntryWithAmounts[]>;
  totals: Totals;
  goal: GoalVersion | null;
  protein: GoalProgress | null;
  kcal: GoalProgress | null;
  carbs: GoalProgress | null;
  fat: GoalProgress | null;
}

export async function getDay(userId: string, date: LocalDate): Promise<DaySummary> {
  const db = getDb();
  const [rows, goal] = await Promise.all([
    db
      .select()
      .from(foodEntry)
      .where(and(eq(foodEntry.userId, userId), eq(foodEntry.localDate, date), isNull(foodEntry.deletedAt)))
      .orderBy(asc(foodEntry.consumedAt)),
    getGoalFor(userId, date),
  ]);
  const entries: EntryWithAmounts[] = rows.map((e) => ({
    ...e,
    amounts: { kcal: num(e.kcal), proteinG: num(e.proteinG), carbsG: num(e.carbsG), fatG: num(e.fatG), fiberG: num(e.fiberG), sugarG: num(e.sugarG), satFatG: num(e.satFatG), saltG: num(e.saltG) },
  }));
  const totals = sumAmounts(entries.map((e) => e.amounts));
  const bySlot: DaySummary["bySlot"] = { breakfast: [], lunch: [], dinner: [], snack: [] };
  for (const e of entries) bySlot[e.mealSlot].push(e);
  return {
    date,
    entries,
    bySlot,
    totals,
    goal,
    protein: goal ? progress(num(goal.proteinG) ?? 0, totals.proteinG) : null,
    kcal: goal ? progress(goal.kcal, totals.kcal) : null,
    carbs: goal ? progress(num(goal.carbsG) ?? 0, totals.carbsG) : null,
    fat: goal ? progress(num(goal.fatG) ?? 0, totals.fatG) : null,
  };
}

export async function getEntry(userId: string, id: string): Promise<FoodEntry | null> {
  const rows = await getDb().select().from(foodEntry).where(and(eq(foodEntry.id, id), eq(foodEntry.userId, userId), isNull(foodEntry.deletedAt))).limit(1);
  return rows[0] ?? null;
}

export interface SavedMealWithItems extends SavedMeal {
  items: (SavedMealItem & { food: FoodItem; servingGrams: number | null })[];
  totals: Totals;
}

export async function listSavedMeals(userId: string): Promise<SavedMealWithItems[]> {
  const db = getDb();
  const meals = await db
    .select()
    .from(savedMeal)
    .where(and(eq(savedMeal.userId, userId), isNull(savedMeal.deletedAt)))
    .orderBy(desc(savedMeal.useCount), asc(savedMeal.name));
  if (meals.length === 0) return [];
  const mealIds = meals.map((m) => m.id);
  // Items and their foods' servings in parallel (the servings query selects the food ids itself).
  const [items, servingRows] = await Promise.all([
    db
      .select({ it: savedMealItem, food: foodItem })
      .from(savedMealItem)
      .innerJoin(foodItem, eq(foodItem.id, savedMealItem.foodItemId))
      .where(inArray(savedMealItem.savedMealId, mealIds))
      .orderBy(asc(savedMealItem.sort)),
    db
      .select()
      .from(foodServing)
      .where(inArray(foodServing.foodItemId, db.select({ id: savedMealItem.foodItemId }).from(savedMealItem).where(inArray(savedMealItem.savedMealId, mealIds)))),
  ]);
  return meals.map((m) => {
    const mine = items
      .filter((i) => i.it.savedMealId === m.id)
      .map((i) => {
        const serving = i.it.servingLabel ? servingRows.find((s) => s.foodItemId === i.food.id && s.label === i.it.servingLabel) : undefined;
        return { ...i.it, food: i.food, servingGrams: serving ? num(serving.grams) : null };
      });
    const totals = sumAmounts(
      mine.map((i) => {
        try {
          return buildSnapshot(i.food, { quantity: num(i.quantity) ?? 0, unit: i.unit, servingGrams: i.servingGrams }).amounts;
        } catch {
          return { kcal: null, proteinG: null, carbsG: null, fatG: null, fiberG: null, sugarG: null, satFatG: null, saltG: null };
        }
      }),
    );
    return { ...m, items: mine, totals };
  });
}

export async function getSavedMeal(userId: string, id: string): Promise<SavedMealWithItems | null> {
  const all = await listSavedMeals(userId);
  return all.find((m) => m.id === id) ?? null;
}

/** Days with at least one entry in a range, for the week/30-day summaries. */
export async function listDayTotals(userId: string, from: LocalDate, to: LocalDate): Promise<{ date: LocalDate; totals: Totals }[]> {
  const rows = await getDb()
    .select()
    .from(foodEntry)
    .where(and(eq(foodEntry.userId, userId), isNull(foodEntry.deletedAt), sql`${foodEntry.localDate} BETWEEN ${from} AND ${to}`))
    .orderBy(asc(foodEntry.localDate));
  const byDate = new Map<string, Amounts[]>();
  for (const e of rows) {
    const list = byDate.get(e.localDate) ?? [];
    list.push({ kcal: num(e.kcal), proteinG: num(e.proteinG), carbsG: num(e.carbsG), fatG: num(e.fatG), fiberG: num(e.fiberG), sugarG: num(e.sugarG), satFatG: num(e.satFatG), saltG: num(e.saltG) });
    byDate.set(e.localDate, list);
  }
  return [...byDate.entries()].map(([date, list]) => ({ date, totals: sumAmounts(list) }));
}
