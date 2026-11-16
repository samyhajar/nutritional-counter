/**
 * Food defaults for the owner: serving sizes for staples, a generic whey
 * protein (custom, clearly labelled as a typical-label estimate) and shake /
 * meal templates. Idempotent; run after import-swiss-fcdb.
 *
 *   pnpm food:seed
 */
import { config as loadEnv } from "dotenv";
import { and, eq, isNull } from "drizzle-orm";

loadEnv({ path: ".env.local" });
loadEnv();

/** Swiss FCDB food IDs (stable across versions). */
const SWISS = {
  egg: "290",
  banana: "381",
  milk35: "14126",
  milk15: "13399",
  peanutButter: "751",
  oatFlakes: "198",
  chickenBreastRaw: "22",
  chickenBreastCooked: "13276",
  riceDry: "427",
  riceCooked: "1066",
} as const;

const SERVINGS: Record<string, { label: string; grams: number; isDefault?: boolean }[]> = {
  [SWISS.egg]: [
    { label: "1 medium egg (55 g)", grams: 55 },
    { label: "1 large egg (63 g)", grams: 63, isDefault: true },
  ],
  [SWISS.banana]: [{ label: "1 medium banana (120 g)", grams: 120, isDefault: true }],
  [SWISS.milk35]: [{ label: "1 glass (250 ml)", grams: 250, isDefault: true }],
  [SWISS.milk15]: [{ label: "1 glass (250 ml)", grams: 250, isDefault: true }],
  [SWISS.peanutButter]: [{ label: "1 tablespoon (16 g)", grams: 16, isDefault: true }],
  [SWISS.oatFlakes]: [{ label: "1 portion (50 g)", grams: 50, isDefault: true }],
  [SWISS.chickenBreastRaw]: [{ label: "1 breast, raw (170 g)", grams: 170, isDefault: true }],
  [SWISS.chickenBreastCooked]: [{ label: "1 breast, cooked (130 g)", grams: 130, isDefault: true }],
  [SWISS.riceDry]: [{ label: "1 portion, dry (75 g)", grams: 75, isDefault: true }],
  [SWISS.riceCooked]: [{ label: "1 portion, cooked (200 g)", grams: 200, isDefault: true }],
};

async function main() {
  const [{ getDb }, schema] = await Promise.all([import("../src/lib/db/client"), import("../src/lib/db/schema")]);
  const db = getDb();
  const ownerId = process.env.OWNER_USER_ID ?? (await db.select({ id: schema.user.id }).from(schema.user).limit(1))[0]?.id;
  if (!ownerId) throw new Error("No owner user.");

  // Servings for staples
  const swissIds = Object.keys(SERVINGS);
  const items = await db.select({ id: schema.foodItem.id, sourceId: schema.foodItem.sourceId }).from(schema.foodItem).where(eq(schema.foodItem.source, "swiss"));
  const byId = new Map(items.map((i) => [i.sourceId!, i.id]));
  let servingCount = 0;
  for (const sid of swissIds) {
    const itemId = byId.get(sid);
    if (!itemId) {
      console.warn(`Swiss food ${sid} not found; run food:import first`);
      continue;
    }
    const existing = await db.select({ id: schema.foodServing.id }).from(schema.foodServing).where(eq(schema.foodServing.foodItemId, itemId));
    if (existing.length) continue;
    await db.insert(schema.foodServing).values(SERVINGS[sid]!.map((s, sort) => ({ foodItemId: itemId, label: s.label, grams: s.grams.toFixed(2), isDefault: s.isDefault ?? false, sort })));
    servingCount += SERVINGS[sid]!.length;
  }
  console.log(`servings added: ${servingCount}`);

  // Generic whey (estimate from typical labels; the owner should replace it with the real product via barcode)
  const [whey] = await db
    .insert(schema.foodItem)
    .values({
      source: "custom",
      sourceId: "generic-whey",
      name: "Whey protein powder (generic, typical label)",
      nameDe: "Whey Protein Pulver (generisch)",
      category: "Supplements",
      basis: "per_100g",
      kcal: "380",
      proteinG: "75",
      carbsG: "8",
      fatG: "6",
      sugarG: "5",
      satFatG: "3",
      saltG: "0.5",
      fiberG: "0",
      energyOrigin: "label",
      completeness: { note: "estimate from typical whey concentrate labels; replace with your product" },
      attribution: "Owner-entered estimate",
      license: "n/a",
    })
    .onConflictDoNothing()
    .returning({ id: schema.foodItem.id });
  const wheyId = whey?.id ?? (await db.select({ id: schema.foodItem.id }).from(schema.foodItem).where(and(eq(schema.foodItem.source, "custom"), eq(schema.foodItem.sourceId, "generic-whey"))).limit(1))[0]!.id;
  const wheyServings = await db.select({ id: schema.foodServing.id }).from(schema.foodServing).where(eq(schema.foodServing.foodItemId, wheyId));
  if (!wheyServings.length) await db.insert(schema.foodServing).values({ foodItemId: wheyId, label: "1 scoop (30 g)", grams: "30.00", isDefault: true });

  // Saved meals and shakes (only if the owner has none)
  const meals = await db.select({ id: schema.savedMeal.id }).from(schema.savedMeal).where(and(eq(schema.savedMeal.userId, ownerId), isNull(schema.savedMeal.deletedAt)));
  if (meals.length === 0) {
    const need = (sid: string) => {
      const id = byId.get(sid);
      if (!id) throw new Error(`Swiss food ${sid} missing`);
      return id;
    };
    const templates: { name: string; kind: "meal" | "shake"; slot: "breakfast" | "snack"; items: { foodItemId: string; quantity: number; unit: "g" | "ml" | "serving"; servingLabel?: string }[] }[] = [
      {
        name: "Whey + milk",
        kind: "shake",
        slot: "snack",
        items: [
          { foodItemId: wheyId, quantity: 1, unit: "serving", servingLabel: "1 scoop (30 g)" },
          { foodItemId: need(SWISS.milk35), quantity: 300, unit: "ml" },
        ],
      },
      {
        name: "Oats, banana & peanut butter shake",
        kind: "shake",
        slot: "breakfast",
        items: [
          { foodItemId: need(SWISS.milk35), quantity: 300, unit: "ml" },
          { foodItemId: need(SWISS.oatFlakes), quantity: 50, unit: "g" },
          { foodItemId: need(SWISS.banana), quantity: 1, unit: "serving", servingLabel: "1 medium banana (120 g)" },
          { foodItemId: need(SWISS.peanutButter), quantity: 1, unit: "serving", servingLabel: "1 tablespoon (16 g)" },
          { foodItemId: wheyId, quantity: 1, unit: "serving", servingLabel: "1 scoop (30 g)" },
        ],
      },
      {
        name: "Four-egg breakfast",
        kind: "meal",
        slot: "breakfast",
        items: [{ foodItemId: need(SWISS.egg), quantity: 4, unit: "serving", servingLabel: "1 large egg (63 g)" }],
      },
      {
        name: "Chicken & rice (cooked weights)",
        kind: "meal",
        slot: "lunch" as "breakfast",
        items: [
          { foodItemId: need(SWISS.chickenBreastCooked), quantity: 200, unit: "g" },
          { foodItemId: need(SWISS.riceCooked), quantity: 200, unit: "g" },
        ],
      },
    ];
    for (const t of templates) {
      const [m] = await db.insert(schema.savedMeal).values({ userId: ownerId, name: t.name, kind: t.kind, defaultSlot: t.slot }).returning({ id: schema.savedMeal.id });
      await db.insert(schema.savedMealItem).values(t.items.map((it, sort) => ({ savedMealId: m!.id, foodItemId: it.foodItemId, quantity: it.quantity.toFixed(3), unit: it.unit, servingLabel: it.servingLabel ?? null, sort })));
    }
    console.log(`saved meals: ${templates.length}`);
  }
  console.log("food seed complete");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
