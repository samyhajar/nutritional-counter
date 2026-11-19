import type { Metadata } from "next";
import { headers } from "next/headers";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { RemindersCard } from "@/features/notifications/components/reminders-card";
import { vapidPublicKey } from "@/features/notifications/server/push";
import { countDevices, getReminderPrefs } from "@/features/notifications/server/queries";
import { Screen } from "@/components/layout/screen";
import { Card, CardHint, CardText, CardTitle } from "@/components/ui/card";
import { GoalsForm } from "@/features/profile/components/goals-form";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { getGoalFor, getProfile, listGoalVersions } from "@/features/profile/server/queries";
import { ScheduleForm } from "@/features/training/components/schedule-form";
import { listActiveRules, listTemplates } from "@/features/training/server/queries";
import { getAuth, requireUserPage } from "@/lib/auth/server";
import { todayLocal } from "@/lib/dates/local-date";
import { getI18n } from "@/lib/i18n/server";
import { getTheme } from "@/lib/theme/server";

import { SecurityPanel, type PasskeyRow } from "./security-panel";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("settings.title") };
}

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const session = await requireUserPage();
  const sp = await searchParams;
  const [{ t }, theme, profile] = await Promise.all([getI18n(), getTheme(), getProfile(session.userId)]);
  const timezone = profile?.timezone ?? "Europe/Vienna";
  const today = todayLocal(timezone);
  const [goal, history, passkeyList, templates, rules, reminders, devices] = await Promise.all([
    getGoalFor(session.userId, today),
    listGoalVersions(session.userId, 5),
    getAuth().api.listPasskeys({ headers: await headers() }),
    listTemplates(session.userId),
    listActiveRules(session.userId, today),
    getReminderPrefs(session.userId),
    countDevices(session.userId),
  ]);
  const passkeys: PasskeyRow[] = passkeyList.map((p) => ({ id: p.id, name: p.name ?? null }));
  const prefs = (profile?.preferences ?? {}) as { rateGoal?: string };

  return (
    <Screen title={t("settings.title")} subtitle={session.email}>
      <Card>
        <CardTitle>{t("settings.language")}</CardTitle>
        <CardText className="mt-1">{t("settings.languageHint")}</CardText>
        <LanguageSwitcher className="mt-4" />
      </Card>

      <Card>
        <CardTitle>{t("settings.appearance")}</CardTitle>
        <CardText className="mt-1">{t("settings.appearanceHint")}</CardText>
        <ThemeSwitcher theme={theme} className="mt-4" />
      </Card>

      <Card>
        <CardTitle>{t("settings.profile")}</CardTitle>
        <div className="mt-4">
          <ProfileForm
            intent="settings"
            submitLabel={t("profile.saveProfile")}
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
        <CardTitle>{t("settings.targets")}</CardTitle>
        <CardText className="mt-1">{t("settings.targetsHint")}</CardText>
        <div className="mt-4">
          <GoalsForm
            intent="settings"
            submitLabel={t("goals.saveNew")}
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
          <ul className="mt-4 flex flex-col gap-1">
            {history.map((g) => (
              <li key={g.id}>
                <CardHint className="tabular">
                  {t("settings.goalHistory", { date: g.effectiveFrom, kcal: g.kcal, protein: Number(g.proteinG), carbs: Number(g.carbsG), fat: Number(g.fatG) })}
                  {g.method === "mifflin_st_jeor" ? ` ${t("settings.estimated")}` : ""}
                </CardHint>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      <Card id="schedule" className="scroll-mt-24">
        <CardTitle>{t("settings.week")}</CardTitle>
        <CardText className="mt-1">{t("settings.weekHint")}</CardText>
        <div className="mt-4">
          <ScheduleForm templates={templates.map((tp) => ({ id: tp.id, name: tp.name, code: tp.code }))} rules={rules} t={t} />
        </div>
      </Card>

      <RemindersCard prefs={reminders.prefs} devices={devices} publicKey={vapidPublicKey()} t={t} saved={sp.saved === "reminders"} error={sp.error === "reminders"} />

      <SecurityPanel passkeys={passkeys} />

      <Card>
        <CardTitle>{t("settings.about")}</CardTitle>
        <CardHint className="mt-1">{t("settings.aboutText", { timezone })}</CardHint>
      </Card>
    </Screen>
  );
}
