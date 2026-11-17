import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

export const FOOD_SOURCES = ["swiss", "off", "custom"] as const;
export const FOOD_BASIS = ["per_100g", "per_100ml"] as const;
export const ENERGY_ORIGINS = ["label", "computed_4_4_9"] as const;
export const MEAL_SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;
export const ENTRY_UNITS = ["g", "ml", "serving"] as const;

/**
 * Food catalog: imported generic foods (Swiss FCDB), cached branded products
 * (Open Food Facts) and label-entered custom foods. Shared rows have no owner;
 * a custom food belongs to the account that entered it. Nutrients are per 100 g
 * or 100 ml. NULL means unknown; never 0.
 */
export const foodItem = pgTable(
  "food_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** NULL for shared catalog rows; set for a user's own custom foods. */
    ownerId: uuid("owner_id").references(() => user.id, { onDelete: "cascade" }),
    source: text("source", { enum: FOOD_SOURCES }).notNull(),
    sourceId: text("source_id"),
    name: text("name").notNull(),
    nameDe: text("name_de"),
    synonyms: text("synonyms"),
    brand: text("brand"),
    barcode: text("barcode"),
    category: text("category"),
    basis: text("basis", { enum: FOOD_BASIS }).notNull().default("per_100g"),
    /** g per ml, used to convert ml → g when known. */
    density: numeric("density", { precision: 6, scale: 3 }),
    kcal: numeric("kcal", { precision: 8, scale: 2 }),
    kj: numeric("kj", { precision: 8, scale: 2 }),
    proteinG: numeric("protein_g", { precision: 7, scale: 3 }),
    carbsG: numeric("carbs_g", { precision: 7, scale: 3 }),
    fatG: numeric("fat_g", { precision: 7, scale: 3 }),
    fiberG: numeric("fiber_g", { precision: 7, scale: 3 }),
    sugarG: numeric("sugar_g", { precision: 7, scale: 3 }),
    satFatG: numeric("sat_fat_g", { precision: 7, scale: 3 }),
    saltG: numeric("salt_g", { precision: 7, scale: 3 }),
    sodiumMg: numeric("sodium_mg", { precision: 9, scale: 3 }),
    energyOrigin: text("energy_origin", { enum: ENERGY_ORIGINS }).notNull().default("label"),
    /** Per-nutrient notes such as trace or below-detection-limit values. */
    completeness: jsonb("completeness").notNull().default({}),
    rawPayload: jsonb("raw_payload"),
    license: text("license"),
    attribution: text("attribution"),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }),
    isArchived: boolean("is_archived").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("food_item_source_uq").on(t.source, t.sourceId),
    index("food_item_barcode_idx").on(t.barcode),
    index("food_item_owner_idx").on(t.ownerId),
    check("food_item_nonnegative", sql`COALESCE(${t.kcal},0) >= 0 AND COALESCE(${t.proteinG},0) >= 0 AND COALESCE(${t.carbsG},0) >= 0 AND COALESCE(${t.fatG},0) >= 0`),
  ],
);

/** Per-user favorites and usage counters for catalog rows (recents, ranking). */
export const foodItemStat = pgTable(
  "food_item_stat",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    foodItemId: uuid("food_item_id")
      .notNull()
      .references(() => foodItem.id, { onDelete: "cascade" }),
    isFavorite: boolean("is_favorite").notNull().default(false),
    useCount: integer("use_count").notNull().default(0),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.foodItemId] }), index("food_item_stat_recent_idx").on(t.userId, t.lastUsedAt)],
);

/** Named portions ("1 egg (60 g)", "1 scoop (30 g)", "1 glass (250 ml)"). */
export const foodServing = pgTable(
  "food_serving",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    foodItemId: uuid("food_item_id")
      .notNull()
      .references(() => foodItem.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    grams: numeric("grams", { precision: 8, scale: 2 }).notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("food_serving_item_idx").on(t.foodItemId), check("food_serving_grams_positive", sql`${t.grams} > 0`)],
);

/**
 * Diary entry. Stores a nutrient snapshot at logging time so catalog updates
 * never rewrite history. Soft-deleted (undo), purged after 30 days.
 */
export const foodEntry = pgTable(
  "food_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    foodItemId: uuid("food_item_id").references(() => foodItem.id, { onDelete: "set null" }),
    localDate: date("local_date").notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }).notNull().defaultNow(),
    mealSlot: text("meal_slot", { enum: MEAL_SLOTS }).notNull().default("snack"),
    quantity: numeric("quantity", { precision: 9, scale: 3 }).notNull(),
    unit: text("unit", { enum: ENTRY_UNITS }).notNull(),
    servingLabel: text("serving_label"),
    gramsTotal: numeric("grams_total", { precision: 9, scale: 2 }).notNull(),
    kcal: numeric("kcal", { precision: 9, scale: 2 }),
    proteinG: numeric("protein_g", { precision: 8, scale: 2 }),
    carbsG: numeric("carbs_g", { precision: 8, scale: 2 }),
    fatG: numeric("fat_g", { precision: 8, scale: 2 }),
    fiberG: numeric("fiber_g", { precision: 8, scale: 2 }),
    sugarG: numeric("sugar_g", { precision: 8, scale: 2 }),
    satFatG: numeric("sat_fat_g", { precision: 8, scale: 2 }),
    saltG: numeric("salt_g", { precision: 8, scale: 2 }),
    snapshotName: text("snapshot_name").notNull(),
    snapshotSource: text("snapshot_source").notNull(),
    energyOrigin: text("energy_origin", { enum: ENERGY_ORIGINS }).notNull().default("label"),
    /** Entries logged together from a saved meal share a group id. */
    groupId: uuid("group_id"),
    note: text("note"),
    clientId: text("client_id").unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("food_entry_user_date_idx").on(t.userId, t.localDate),
    check("food_entry_quantity_positive", sql`${t.quantity} > 0`),
    check("food_entry_grams_positive", sql`${t.gramsTotal} > 0`),
  ],
);

/** Reusable meals and shake recipes. */
export const savedMeal = pgTable(
  "saved_meal",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: text("kind", { enum: ["meal", "shake"] }).notNull().default("meal"),
    defaultSlot: text("default_slot", { enum: MEAL_SLOTS }),
    note: text("note"),
    useCount: integer("use_count").notNull().default(0),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [index("saved_meal_user_idx").on(t.userId)],
);

export const savedMealItem = pgTable(
  "saved_meal_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    savedMealId: uuid("saved_meal_id")
      .notNull()
      .references(() => savedMeal.id, { onDelete: "cascade" }),
    foodItemId: uuid("food_item_id")
      .notNull()
      .references(() => foodItem.id, { onDelete: "restrict" }),
    quantity: numeric("quantity", { precision: 9, scale: 3 }).notNull(),
    unit: text("unit", { enum: ENTRY_UNITS }).notNull(),
    servingLabel: text("serving_label"),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("saved_meal_item_meal_idx").on(t.savedMealId), check("saved_meal_item_quantity_positive", sql`${t.quantity} > 0`)],
);

export type FoodItem = typeof foodItem.$inferSelect;
export type FoodItemStat = typeof foodItemStat.$inferSelect;
export type FoodServing = typeof foodServing.$inferSelect;
export type FoodEntry = typeof foodEntry.$inferSelect;
export type SavedMeal = typeof savedMeal.$inferSelect;
export type SavedMealItem = typeof savedMealItem.$inferSelect;
