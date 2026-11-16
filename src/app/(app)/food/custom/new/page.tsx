import type { Metadata } from "next";

import { Screen } from "@/components/layout/screen";
import { CardHint } from "@/components/ui/card";
import { CustomFoodForm } from "@/features/nutrition/components/custom-food-form";
import { requireOwnerPage } from "@/lib/auth/server";

export const metadata: Metadata = { title: "New food" };

export default async function NewCustomFoodPage({ searchParams }: PageProps<"/food/custom/new">) {
  await requireOwnerPage();
  const sp = await searchParams;
  return (
    <Screen title="Food from a label" subtitle="Values per 100 g or 100 ml">
      <CardHint>For products without a barcode match, or a mass gainer: copy the label exactly. You can add one serving size (e.g. a scoop weighed on your scale).</CardHint>
      <CustomFoodForm date={typeof sp.date === "string" ? sp.date : ""} slot={typeof sp.slot === "string" ? sp.slot : "snack"} />
    </Screen>
  );
}
