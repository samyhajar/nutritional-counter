"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";

import type { ActionState } from "@/features/profile/action-state";
import { getProfile } from "@/features/profile/server/queries";
import { requireUser } from "@/lib/auth/server";
import { addLocalDays, isLocalDate, todayLocal } from "@/lib/dates/local-date";
import { getDb } from "@/lib/db/client";
import { foodEntry, foodItem, foodItemStat, foodServing, savedMeal, savedMealItem } from "@/lib/db/schema";
import { getLocale } from "@/lib/i18n/server";

import { foodDisplayName } from "../domain/display";

import { buildSnapshot } from "../domain/entry";
import { num } from "../domain/nutrients";
import { getOffProduct, ProviderError, searchOff } from "../providers/off";
import type { FoodCandidate } from "../providers/types";
import { getFood, getSavedMeal } from "./queries";

const slot = z.enum(["breakfast", "lunch", "dinner", "snack"]);
const localDate = z.string().refine(isLocalDate, "Invalid date");

function revalidateFood(date?: string) {
  revalidatePath("/food");
  revalidatePath("/today");
  if (date) revalidatePath(`/food?date=${date}`);
}

async function tz(userId: string) {
  return (await getProfile(userId))?.timezone ?? "Europe/Vienna";
}

// ---------------------------------------------------------------------------
// Entries
// ---------------------------------------------------------------------------

const entrySchema = z.object({
  entryId: z.string().uuid().optional(),
  foodItemId: z.string().uuid(),
  date: localDate,
  slot,
  quantity: z.coerce.number().positive("validation.amount").max(100000),
  unit: z.enum(["g", "ml", "serving"]),
  servingLabel: z.string().max(80).optional().or(z.literal("")),
  note: z.string().max(200).optional().or(z.literal("")),
  clientId: z.string().min(8).max(64).optional(),
});

export async function saveEntryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireUser();
  const parsed = entrySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, errors: { quantity: parsed.error.issues[0]?.message ?? "validation.invalid" } };
  const input = parsed.data;
  const food = await getFood(input.foodItemId, session.userId);
  if (!food) return { ok: false, message: "portion.foodNotFound" };

  const serving = input.unit === "serving" ? food.servings.find((s) => s.label === input.servingLabel) ?? food.servings[0] : undefined;
  if (input.unit === "serving" && !serving) return { ok: false, errors: { quantity: "portion.noServing" } };

  let snapshot;
  try {
    snapshot = buildSnapshot(food, { quantity: input.quantity, unit: input.unit, servingGrams: serving ? num(serving.grams) : null });
  } catch (e) {
    return { ok: false, errors: { quantity: e instanceof Error ? e.message : "Invalid portion" } };
  }
  const db = getDb();
  const locale = await getLocale();
  const values = {
    userId: session.userId,
    foodItemId: food.id,
    localDate: input.date,
    mealSlot: input.slot,
    quantity: input.quantity.toFixed(3),
    unit: input.unit,
    servingLabel: serving?.label ?? null,
    gramsTotal: snapshot.gramsTotal.toFixed(2),
    kcal: s(snapshot.amounts.kcal),
    proteinG: s(snapshot.amounts.proteinG),
    carbsG: s(snapshot.amounts.carbsG),
    fatG: s(snapshot.amounts.fatG),
    fiberG: s(snapshot.amounts.fiberG),
    sugarG: s(snapshot.amounts.sugarG),
    satFatG: s(snapshot.amounts.satFatG),
    saltG: s(snapshot.amounts.saltG),
    snapshotName: food.brand ? `${foodDisplayName(food, locale)} (${food.brand})` : foodDisplayName(food, locale),
    snapshotSource: food.source,
    energyOrigin: snapshot.energyOrigin,
    note: input.note || null,
    updatedAt: new Date(),
  };

  if (input.entryId) {
    await db.update(foodEntry).set(values).where(and(eq(foodEntry.id, input.entryId), eq(foodEntry.userId, session.userId)));
  } else {
    await db.batch([
      db.insert(foodEntry).values({ ...values, clientId: input.clientId ?? null }).onConflictDoNothing({ target: foodEntry.clientId }),
      db
        .insert(foodItemStat)
        .values({ userId: session.userId, foodItemId: food.id, useCount: 1, lastUsedAt: new Date() })
        .onConflictDoUpdate({ target: [foodItemStat.userId, foodItemStat.foodItemId], set: { useCount: sql`${foodItemStat.useCount} + 1`, lastUsedAt: new Date() } }),
    ]);
  }
  revalidateFood(input.date);
  redirect(`/food?date=${input.date}`);
}

export async function deleteEntryAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const id = z.string().uuid().parse(formData.get("entryId"));
  const rows = await getDb()
    .update(foodEntry)
    .set({ deletedAt: new Date() })
    .where(and(eq(foodEntry.id, id), eq(foodEntry.userId, session.userId)))
    .returning({ date: foodEntry.localDate });
  const date = rows[0]?.date;
  revalidateFood(date);
  redirect(date ? `/food?date=${date}` : "/food");
}

export async function duplicateEntryAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const id = z.string().uuid().parse(formData.get("entryId"));
  const targetDate = formData.get("date");
  const db = getDb();
  const rows = await db.select().from(foodEntry).where(and(eq(foodEntry.id, id), eq(foodEntry.userId, session.userId))).limit(1);
  const e = rows[0];
  if (!e) throw new Error("Entry not found");
  const date = typeof targetDate === "string" && isLocalDate(targetDate) ? targetDate : todayLocal(await tz(session.userId));
  await db.insert(foodEntry).values({ ...cloneEntry(e), localDate: date, groupId: null });
  revalidateFood(date);
  redirect(`/food?date=${date}`);
}

/** Copies every entry of the previous day (or one slot of it) onto the given day. */
export async function copyPreviousDayAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const date = localDate.parse(formData.get("date"));
  const onlySlot = slot.optional().parse(formData.get("slot") || undefined);
  const from = addLocalDays(date, -1);
  const db = getDb();
  const rows = await db
    .select()
    .from(foodEntry)
    .where(and(eq(foodEntry.userId, session.userId), eq(foodEntry.localDate, from), isNull(foodEntry.deletedAt), onlySlot ? eq(foodEntry.mealSlot, onlySlot) : undefined));
  if (rows.length) {
    await db.insert(foodEntry).values(
      rows.map((e) => ({ ...cloneEntry(e), localDate: date })),
    );
  }
  revalidateFood(date);
  redirect(`/food?date=${date}`);
}

// ---------------------------------------------------------------------------
// Catalog: favorites, Open Food Facts, custom foods
// ---------------------------------------------------------------------------

export async function toggleFavoriteAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const id = z.string().uuid().parse(formData.get("foodItemId"));
  if (!(await getFood(id, session.userId))) throw new Error("Food not found");
  await getDb()
    .insert(foodItemStat)
    .values({ userId: session.userId, foodItemId: id, isFavorite: true })
    .onConflictDoUpdate({ target: [foodItemStat.userId, foodItemStat.foodItemId], set: { isFavorite: sql`NOT ${foodItemStat.isFavorite}` } });
  revalidatePath("/food/add");
  const back = formData.get("back");
  redirect(typeof back === "string" && back.startsWith("/") ? (back as "/food") : "/food/add");
}

async function upsertCandidate(c: FoodCandidate): Promise<string> {
  const db = getDb();
  const values = {
    source: c.source,
    sourceId: c.sourceId,
    name: c.name,
    nameDe: c.nameDe,
    brand: c.brand,
    barcode: c.barcode,
    category: c.category,
    basis: c.basis,
    density: c.density === null ? null : String(c.density),
    kcal: s(c.per100.kcal),
    proteinG: s(c.per100.proteinG),
    carbsG: s(c.per100.carbsG),
    fatG: s(c.per100.fatG),
    fiberG: s(c.per100.fiberG),
    sugarG: s(c.per100.sugarG),
    satFatG: s(c.per100.satFatG),
    saltG: s(c.per100.saltG),
    energyOrigin: c.energyOrigin,
    completeness: c.completeness,
    rawPayload: c.rawPayload,
    license: c.license,
    attribution: c.attribution,
    fetchedAt: new Date(),
    updatedAt: new Date(),
  };
  const rows = await db
    .insert(foodItem)
    .values(values)
    .onConflictDoUpdate({ target: [foodItem.source, foodItem.sourceId], set: values })
    .returning({ id: foodItem.id });
  const id = rows[0]!.id;
  const existing = await db.select({ id: foodServing.id }).from(foodServing).where(eq(foodServing.foodItemId, id));
  if (existing.length === 0 && c.servings.length) {
    await db.insert(foodServing).values(c.servings.map((sv, sort) => ({ foodItemId: id, label: sv.label, grams: sv.grams.toFixed(2), isDefault: sort === 0, sort })));
  }
  return id;
}

/** Looks a product up on Open Food Facts, stores it in the catalog and opens the portion screen. */
export async function importOffProductAction(formData: FormData): Promise<void> {
  await requireUser();
  const code = z.string().min(8).max(20).parse(String(formData.get("barcode") ?? "").replace(/\D/g, ""));
  const date = String(formData.get("date") ?? "");
  const mealSlot = String(formData.get("slot") ?? "snack");
  let candidate: FoodCandidate | null;
  try {
    candidate = await getOffProduct(code);
  } catch (e) {
    const msg = e instanceof ProviderError ? e.message : "Lookup failed";
    redirect(`/food/add?date=${date}&slot=${mealSlot}&error=${encodeURIComponent(msg)}`);
  }
  if (!candidate) redirect(`/food/add?date=${date}&slot=${mealSlot}&error=${encodeURIComponent(`No product found for barcode ${code}`)}`);
  const id = await upsertCandidate(candidate);
  redirect(`/food/add/${id}?date=${date}&slot=${mealSlot}`);
}

export interface OffSearchResult {
  results: (FoodCandidate & { id?: string })[];
  error?: string;
}

/** Server-side OFF search for the add screen; results are not cached until picked. */
export async function searchOffProducts(query: string): Promise<OffSearchResult> {
  await requireUser();
  try {
    return { results: await searchOff(query, { limit: 20, preferCountry: "austria" }) };
  } catch (e) {
    return { results: [], error: e instanceof ProviderError ? e.message : "Open Food Facts is unreachable right now." };
  }
}

/** Stores a search hit (posted back as JSON) and opens the portion screen. */
export async function useOffCandidateAction(formData: FormData): Promise<void> {
  await requireUser();
  const raw = String(formData.get("candidate") ?? "");
  const date = String(formData.get("date") ?? "");
  const mealSlot = String(formData.get("slot") ?? "snack");
  let candidate: FoodCandidate;
  try {
    candidate = JSON.parse(raw) as FoodCandidate;
    if (candidate.source !== "off" || !candidate.sourceId) throw new Error("bad candidate");
  } catch {
    redirect(`/food/add?date=${date}&slot=${mealSlot}&error=Invalid%20product`);
  }
  // Re-fetch the authoritative record rather than trusting the posted numbers.
  let fresh: FoodCandidate | null = null;
  try {
    fresh = await getOffProduct(candidate.sourceId);
  } catch {
    fresh = null;
  }
  const id = await upsertCandidate(fresh ?? candidate);
  redirect(`/food/add/${id}?date=${date}&slot=${mealSlot}`);
}

const customFoodSchema = z.object({
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().max(80).optional().or(z.literal("")),
  basis: z.enum(["per_100g", "per_100ml"]).default("per_100g"),
  kcal: z.coerce.number().min(0).max(1000),
  proteinG: z.coerce.number().min(0).max(100),
  carbsG: z.coerce.number().min(0).max(100),
  fatG: z.coerce.number().min(0).max(100),
  fiberG: z.coerce.number().min(0).max(100).optional(),
  sugarG: z.coerce.number().min(0).max(100).optional(),
  satFatG: z.coerce.number().min(0).max(100).optional(),
  saltG: z.coerce.number().min(0).max(100).optional(),
  servingLabel: z.string().trim().max(80).optional().or(z.literal("")),
  servingGrams: z.coerce.number().positive().max(5000).optional(),
  date: z.string().optional(),
  slot: z.string().optional(),
});

export async function createCustomFoodAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireUser();
  const entries = Object.fromEntries(formData);
  for (const k of ["fiberG", "sugarG", "satFatG", "saltG", "servingGrams"]) if (entries[k] === "") delete entries[k];
  const parsed = customFoodSchema.safeParse(entries);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0] ?? "form")] ??= i.message;
    return { ok: false, errors };
  }
  const f = parsed.data;
  const db = getDb();
  const [row] = await db
    .insert(foodItem)
    .values({
      ownerId: session.userId,
      source: "custom",
      sourceId: crypto.randomUUID(),
      name: f.name,
      brand: f.brand || null,
      basis: f.basis,
      kcal: f.kcal.toFixed(2),
      proteinG: f.proteinG.toFixed(3),
      carbsG: f.carbsG.toFixed(3),
      fatG: f.fatG.toFixed(3),
      fiberG: f.fiberG === undefined ? null : f.fiberG.toFixed(3),
      sugarG: f.sugarG === undefined ? null : f.sugarG.toFixed(3),
      satFatG: f.satFatG === undefined ? null : f.satFatG.toFixed(3),
      saltG: f.saltG === undefined ? null : f.saltG.toFixed(3),
      energyOrigin: "label",
      attribution: "Label values entered by the user",
      license: "n/a",
    })
    .returning({ id: foodItem.id });
  if (f.servingLabel && f.servingGrams) {
    await db.insert(foodServing).values({ foodItemId: row!.id, label: f.servingLabel, grams: f.servingGrams.toFixed(2), isDefault: true });
  }
  redirect(`/food/add/${row!.id}?date=${f.date ?? ""}&slot=${f.slot ?? "snack"}`);
}

// ---------------------------------------------------------------------------
// Saved meals
// ---------------------------------------------------------------------------

export async function logSavedMealAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const mealId = z.string().uuid().parse(formData.get("mealId"));
  const date = localDate.parse(formData.get("date"));
  const mealSlot = slot.parse(formData.get("slot"));
  const multiplier = z.coerce.number().positive().max(10).default(1).parse(formData.get("multiplier") || 1);
  const meal = await getSavedMeal(session.userId, mealId);
  if (!meal) throw new Error("Meal not found");
  const groupId = crypto.randomUUID();
  const db = getDb();
  const rows = meal.items.map((it) => {
    const quantity = (num(it.quantity) ?? 0) * multiplier;
    const snap = buildSnapshot(it.food, { quantity, unit: it.unit, servingGrams: it.servingGrams });
    return {
      userId: session.userId,
      foodItemId: it.food.id,
      localDate: date,
      mealSlot,
      quantity: quantity.toFixed(3),
      unit: it.unit,
      servingLabel: it.servingLabel,
      gramsTotal: snap.gramsTotal.toFixed(2),
      kcal: s(snap.amounts.kcal),
      proteinG: s(snap.amounts.proteinG),
      carbsG: s(snap.amounts.carbsG),
      fatG: s(snap.amounts.fatG),
      fiberG: s(snap.amounts.fiberG),
      sugarG: s(snap.amounts.sugarG),
      satFatG: s(snap.amounts.satFatG),
      saltG: s(snap.amounts.saltG),
      snapshotName: it.food.brand ? `${it.food.name} (${it.food.brand})` : it.food.name,
      snapshotSource: it.food.source,
      energyOrigin: snap.energyOrigin,
      groupId,
      note: meal.name,
    };
  });
  if (rows.length) {
    await db.batch([
      db.insert(foodEntry).values(rows),
      db.update(savedMeal).set({ useCount: sql`${savedMeal.useCount} + 1`, lastUsedAt: new Date() }).where(eq(savedMeal.id, meal.id)),
    ]);
  }
  revalidateFood(date);
  redirect(`/food?date=${date}`);
}

/** Saves one slot of a day as a reusable meal. */
export async function saveSlotAsMealAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const date = localDate.parse(formData.get("date"));
  const mealSlot = slot.parse(formData.get("slot"));
  const name = z.string().trim().min(2).max(80).parse(formData.get("name"));
  const db = getDb();
  const entries = await db
    .select()
    .from(foodEntry)
    .where(and(eq(foodEntry.userId, session.userId), eq(foodEntry.localDate, date), eq(foodEntry.mealSlot, mealSlot), isNull(foodEntry.deletedAt), sql`${foodEntry.foodItemId} IS NOT NULL`));
  if (entries.length === 0) redirect(`/food?date=${date}`);
  const [m] = await db.insert(savedMeal).values({ userId: session.userId, name, kind: "meal", defaultSlot: mealSlot }).returning({ id: savedMeal.id });
  await db.insert(savedMealItem).values(entries.map((e, sort) => ({ savedMealId: m!.id, foodItemId: e.foodItemId!, quantity: e.quantity, unit: e.unit, servingLabel: e.servingLabel, sort })));
  revalidatePath("/food/meals");
  redirect("/food/meals");
}

export async function deleteSavedMealAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const id = z.string().uuid().parse(formData.get("mealId"));
  await getDb().update(savedMeal).set({ deletedAt: new Date() }).where(and(eq(savedMeal.id, id), eq(savedMeal.userId, session.userId)));
  revalidatePath("/food/meals");
  redirect("/food/meals");
}

/** Copyable fields of an entry (no ids, timestamps or idempotency key). */
function cloneEntry(e: typeof foodEntry.$inferSelect): Omit<typeof foodEntry.$inferInsert, "id" | "createdAt" | "updatedAt" | "deletedAt" | "clientId" | "consumedAt"> {
  return {
    userId: e.userId, foodItemId: e.foodItemId, localDate: e.localDate, mealSlot: e.mealSlot, quantity: e.quantity, unit: e.unit, servingLabel: e.servingLabel,
    gramsTotal: e.gramsTotal, kcal: e.kcal, proteinG: e.proteinG, carbsG: e.carbsG, fatG: e.fatG, fiberG: e.fiberG, sugarG: e.sugarG, satFatG: e.satFatG, saltG: e.saltG,
    snapshotName: e.snapshotName, snapshotSource: e.snapshotSource, energyOrigin: e.energyOrigin, groupId: e.groupId, note: e.note,
  };
}

function s(v: number | null): string | null {
  return v === null ? null : v.toFixed(2);
}
