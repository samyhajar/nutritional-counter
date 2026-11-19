import type { Metadata } from "next";

import { Screen } from "@/components/layout/screen";
import { CardText } from "@/components/ui/card";
import { CustomFoodForm } from "@/features/nutrition/components/custom-food-form";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("custom.title") };
}

export default async function NewCustomFoodPage({ searchParams }: PageProps<"/food/custom/new">) {
  await requireUserPage();
  const { t } = await getI18n();
  const sp = await searchParams;
  return (
    <Screen title={t("custom.title")} subtitle={t("custom.subtitle")}>
      <CardText className="px-1">{t("custom.hint")}</CardText>
      <CustomFoodForm date={typeof sp.date === "string" ? sp.date : ""} slot={typeof sp.slot === "string" ? sp.slot : "snack"} />
    </Screen>
  );
}
