import type { Metadata } from "next";
import { headers } from "next/headers";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { GoalsForm } from "@/features/profile/components/goals-form";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { getGoalFor, getProfile, listGoalVersions } from "@/features/profile/server/queries";
import { ScheduleForm } from "@/features/training/components/schedule-form";
import { listActiveRules, listTemplates } from "@/features/training/server/queries";
import { getAuth, requireUserPage } from "@/lib/auth/server";
import { todayLocal } from "@/lib/dates/local-date";

import { SecurityPanel, type PasskeyRow } from "./security-panel";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await requireUserPage();
  const profile = await getProfile(session.userId);
  const timezone = profile?.timezone ?? "Europe/Vienna";
  const today = todayLocal(timezone);
  const [goal, history, passkeyList, templates, rules] = await Promise.all([
    getGoalFor(session.userId, today),
    listGoalVersions(session.userId, 5),
    getAuth().api.listPasskeys({ headers: await headers() }),
    listTemplates(session.userId),
    listActiveRules(session.userId, today),
  ]);
  const passkeys: PasskeyRow[] = passkeyList.map((p) => ({ id: p.id, name: p.name ?? null }));
  const prefs = (profile?.preferences ?? {}) as { rateGoal?: string };

  return (
    <Screen title="Settings" subtitle={session.email}>
      <Card>
        <CardTitle>Profile</CardTitle>
        <div className="mt-3">
          <ProfileForm
            intent="settings"
            submitLabel="Save profile"
            defaults={{
              displayName: profile?.displayName,
              heightCm: profile?.heightCm,
              birthDate: profile?.birthDate,
              sexForFormula: profile?.sexForFormula,
              activityLevel: profile?.activityLevel,
              rateGoal: prefs.rateGoal,
              weightKg: "",
            }}
          />
        </div>
      </Card>

      <Card>
        <CardTitle>Nutrition targets</CardTitle>
        <CardHint className="mt-1">
          Saving creates a new version effective from today. Past days keep the targets they had.
        </CardHint>
        <div className="mt-3">
          <GoalsForm
            intent="settings"
            submitLabel="Save new targets"
            defaults={{
              kcal: goal?.kcal ?? 2400,
              proteinG: Number(goal?.proteinG ?? 130),
              carbsG: Number(goal?.carbsG ?? 280),
              fatG: Number(goal?.fatG ?? 70),
              method: "manual",
            }}
          />
        </div>
        {history.length > 0 ? (
          <ul className="mt-4 flex flex-col gap-1 text-[13px] text-fg-muted tabular">
            {history.map((g) => (
              <li key={g.id}>
                From {g.effectiveFrom}: {g.kcal} kcal · P {Number(g.proteinG)} · C {Number(g.carbsG)} · F {Number(g.fatG)}
                {g.method === "mifflin_st_jeor" ? " · estimated" : ""}
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      <Card id="schedule">
        <CardTitle>Training week</CardTitle>
        <CardHint className="mt-1">
          Which workout on which day. Changes apply from today; sessions you already moved or started stay as they are.
        </CardHint>
        <div className="mt-3">
          <ScheduleForm templates={templates.map((t) => ({ id: t.id, name: t.name, code: t.code }))} rules={rules} />
        </div>
      </Card>

      <SecurityPanel passkeys={passkeys} />

      <Card>
        <CardTitle>About</CardTitle>
        <CardHint className="mt-1">
          Timezone {timezone}. Generic foods: Swiss Food Composition Database V 7.1, Federal Food Safety and Veterinary
          Office FSVO (naehrwertdaten.ch). Branded products: Open Food Facts (ODbL). Exercise images and instructions:
          free-exercise-db (public domain). This app tracks and educates; it is not a medical device.
        </CardHint>
      </Card>
    </Screen>
  );
}
