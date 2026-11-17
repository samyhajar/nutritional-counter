import type { Metadata } from "next";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { getLatestWeight } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("progress.title") };
}

export default async function ProgressPage() {
  const session = await requireUserPage();
  const { t } = await getI18n();
  const weight = await getLatestWeight(session.userId);
  return (
    <Screen title={t("progress.title")}>
      <Card>
        <CardTitle>{t("progress.bodyWeight")}</CardTitle>
        <CardHint className="mt-1 tabular">{weight ? t("progress.latest", { weight: Number(weight.weightKg), date: weight.localDate }) : t("progress.noWeight")}</CardHint>
      </Card>
      <Card>
        <CardTitle>{t("progress.comingTitle")}</CardTitle>
        <CardHint className="mt-1">{t("progress.comingHint")}</CardHint>
      </Card>
    </Screen>
  );
}
