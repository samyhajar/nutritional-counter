import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint } from "@/components/ui/card";
import { PortionForm } from "@/features/nutrition/components/portion-form";
import { deleteEntryAction, duplicateEntryAction } from "@/features/nutrition/server/actions";
import { getEntry, getFood } from "@/features/nutrition/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { addLocalDays } from "@/lib/dates/local-date";

export const metadata: Metadata = { title: "Edit entry" };

export default async function EntryPage({ params }: PageProps<"/food/entry/[id]">) {
  const session = await requireUserPage();
  const { id } = await params;
  const entry = await getEntry(session.userId, id);
  if (!entry) notFound();
  const food = entry.foodItemId ? await getFood(entry.foodItemId, session.userId) : null;

  return (
    <Screen title={entry.snapshotName} subtitle={`${entry.localDate} · ${entry.mealSlot}`}>
      {food ? (
        <PortionForm
          food={{ ...food, servings: food.servings.map((s) => ({ label: s.label, grams: Number(s.grams) })) }}
          date={entry.localDate}
          slot={entry.mealSlot}
          entry={{ id: entry.id, quantity: Number(entry.quantity), unit: entry.unit, servingLabel: entry.servingLabel, note: entry.note }}
        />
      ) : (
        <CardHint>The original food is no longer in the catalog; the logged values are kept as they were.</CardHint>
      )}
      <Card>
        <div className="flex flex-col gap-2">
          <form action={duplicateEntryAction}>
            <input type="hidden" name="entryId" value={entry.id} />
            <input type="hidden" name="date" value={entry.localDate} />
            <Button type="submit" variant="secondary" full>Log again today</Button>
          </form>
          <form action={duplicateEntryAction}>
            <input type="hidden" name="entryId" value={entry.id} />
            <input type="hidden" name="date" value={addLocalDays(entry.localDate, 1)} />
            <Button type="submit" variant="ghost" full>Copy to tomorrow</Button>
          </form>
          <form action={deleteEntryAction}>
            <input type="hidden" name="entryId" value={entry.id} />
            <Button type="submit" variant="ghost" full className="text-danger">Delete entry</Button>
          </form>
        </div>
      </Card>
      <CardHint>Logged values are a snapshot from {entry.snapshotSource === "swiss" ? "the Swiss Food Composition Database" : entry.snapshotSource === "off" ? "Open Food Facts" : "your own entry"}; later catalog updates never change past days.</CardHint>
    </Screen>
  );
}
