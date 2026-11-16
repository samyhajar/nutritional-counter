import type { Metadata } from "next";
import Link from "next/link";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { InstallHint } from "@/components/pwa/install-hint";
import { getGoalFor, getProfile } from "@/features/profile/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";
import { todayLocal } from "@/lib/dates/local-date";

export const metadata: Metadata = { title: "Today" };

function greetingFor(hour: number): string {
  if (hour < 5) return "Still up";
  if (hour < 11) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function TodayPage() {
  const session = await requireOwnerPage();
  const profile = await getProfile(session.userId);
  const timezone = profile?.timezone ?? "Europe/Vienna";
  const now = new TZDate(new Date(), timezone);
  const today = todayLocal(timezone);
  const goal = await getGoalFor(session.userId, today);
  const name = profile?.displayName || session.name;

  return (
    <Screen title={`${greetingFor(now.getHours())}${name ? `, ${name}` : ""}`} subtitle={format(now, "EEEE, d MMMM")}>
      <InstallHint />

      <Card>
        <CardTitle>Today&apos;s training</CardTitle>
        <CardHint className="mt-1">
          Your four-day upper/lower plan arrives with the training module. Until then, log sessions by hand in your notes;
          they can be backfilled later.
        </CardHint>
      </Card>

      <Card>
        <div className="flex items-baseline justify-between">
          <CardTitle>Nutrition targets</CardTitle>
          <Link href="/settings" className="text-[13px] text-accent">
            Edit
          </Link>
        </div>
        {goal ? (
          <dl className="mt-3 grid grid-cols-2 gap-3 tabular">
            <Metric label="Protein" value={`${Number(goal.proteinG)} g`} primary />
            <Metric label="Energy" value={`${goal.kcal} kcal`} />
            <Metric label="Carbs" value={`${Number(goal.carbsG)} g`} />
            <Metric label="Fat" value={`${Number(goal.fatG)} g`} />
          </dl>
        ) : (
          <CardHint className="mt-1">No targets yet.</CardHint>
        )}
        <CardHint className="mt-3">Food logging and remaining-macro tracking come next (Phase 2).</CardHint>
      </Card>
    </Screen>
  );
}

function Metric({ label, value, primary = false }: { label: string; value: string; primary?: boolean }) {
  return (
    <div className={primary ? "rounded-control bg-accent-soft p-3" : "rounded-control bg-surface-raised p-3"}>
      <dt className="text-[12px] font-medium uppercase tracking-wide text-fg-muted">{label}</dt>
      <dd className={primary ? "text-2xl font-semibold text-fg" : "text-xl font-semibold text-fg"}>{value}</dd>
    </div>
  );
}
