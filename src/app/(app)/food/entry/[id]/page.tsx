import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardText } from "@/components/ui/card";
import { PortionForm } from "@/features/nutrition/components/portion-form";
import { deleteEntryAction, duplicateEntryAction } from "@/features/nutrition/server/actions";
import { getEntry, getFood } from "@/features/nutrition/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { addLocalDays } from "@/lib/dates/local-date";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("entry.title") };
}

export default async function EntryPage({ params }: PageProps<"/food/entry/[id]">) {
  const session = await requireUserPage();
  const { t } = await getI18n();
  const { id } = await params;
  const entry = await getEntry(session.userId, id);
  if (!entry) notFound();
  const food = entry.foodItemId ? await getFood(entry.foodItemId, session.userId) : null;
  const source = entry.snapshotSource === "swiss" ? t("entry.sourceSwiss") : entry.snapshotSource === "off" ? t("entry.sourceOff") : t("entry.sourceOwn");

  return (
    <Screen title={entry.snapshotName} subtitle={`${entry.localDate} · ${t(`slot.${entry.mealSlot}`)}`}>
      {food ? (
        <PortionForm
          food={{ ...food, servings: food.servings.map((s) => ({ label: s.label, grams: Number(s.grams) })) }}
          date={entry.localDate}
          slot={entry.mealSlot}
          entry={{ id: entry.id, quantity: Number(entry.quantity), unit: entry.unit, servingLabel: entry.servingLabel, note: entry.note }}
        />
      ) : (
        <CardText className="px-1">{t("entry.gone")}</CardText>
      )}
      <Card>
        <div className="flex flex-col gap-2">
          <form action={duplicateEntryAction}>
            <input type="hidden" name="entryId" value={entry.id} />
            <input type="hidden" name="date" value={entry.localDate} />
            <Button type="submit" variant="secondary" full>
              {t("entry.logAgain")}
            </Button>
          </form>
          <form action={duplicateEntryAction}>
            <input type="hidden" name="entryId" value={entry.id} />
            <input type="hidden" name="date" value={addLocalDays(entry.localDate, 1)} />
            <Button type="submit" variant="secondary" full>
              {t("entry.copyTomorrow")}
            </Button>
          </form>
          <form action={deleteEntryAction}>
            <input type="hidden" name="entryId" value={entry.id} />
            <Button type="submit" variant="danger" full>
              {t("entry.delete")}
            </Button>
          </form>
        </div>
      </Card>
      <p className="px-1 text-[13px] text-fg-muted">{t("entry.snapshot", { source })}</p>
    </Screen>
  );
}
