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

export const metadata: Metadata = { title: "Log a past session" };

export default async function LogPastPage() {
  const session = await requireUserPage();
  const [templates, profile] = await Promise.all([listTemplates(session.userId), getProfile(session.userId)]);
  const today = todayLocal(profile?.timezone ?? "Europe/Vienna");

  return (
    <Screen title="Log a past session">
      <Card>
        <CardHint>Creates a finished session on that date so you can enter the sets you did. Useful for the first week before the app existed.</CardHint>
        <form action={startWorkoutAction} className="mt-3 flex flex-col gap-3">
          <Field label="Session" htmlFor="templateCode">
            <Select id="templateCode" name="templateCode" required defaultValue={templates[0]?.code}>
              {templates.map((t) => (
                <option key={t.id} value={t.code}>{t.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Date" htmlFor="date">
            <Input id="date" name="date" type="date" required defaultValue={today} max={today} />
          </Field>
          <Button type="submit" size="lg" full>
            Create and enter sets
          </Button>
        </form>
      </Card>
    </Screen>
  );
}
