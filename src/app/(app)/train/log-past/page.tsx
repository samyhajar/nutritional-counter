import type { Metadata } from "next";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { startWorkoutAction } from "@/features/training/server/actions";
import { listTemplates } from "@/features/training/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { todayLocal } from "@/lib/dates/local-date";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("logPast.title") };
}

export default async function LogPastPage() {
  const session = await requireUserPage();
  const { t } = await getI18n();
  const [templates, profile] = await Promise.all([listTemplates(session.userId), getProfile(session.userId)]);
  const today = todayLocal(profile?.timezone ?? "Europe/Vienna");

  return (
    <Screen title={t("logPast.title")}>
      <Card>
        <CardHint>{t("logPast.hint")}</CardHint>
        <form action={startWorkoutAction} className="mt-3 flex flex-col gap-3">
          <Field label={t("logPast.session")} htmlFor="templateCode">
            <Select id="templateCode" name="templateCode" required defaultValue={templates[0]?.code}>
              {templates.map((tp) => (
                <option key={tp.id} value={tp.code}>
                  {tp.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("common.date")} htmlFor="date">
            <Input id="date" name="date" type="date" required defaultValue={today} max={today} />
          </Field>
          <Button type="submit" size="lg" full>
            {t("logPast.submit")}
          </Button>
        </form>
      </Card>
    </Screen>
  );
}
