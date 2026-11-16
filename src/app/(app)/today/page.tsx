import type { Metadata } from "next";
import Link from "next/link";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { ChevronRight } from "lucide-react";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { InstallHint } from "@/components/pwa/install-hint";
import { getGoalFor, getProfile } from "@/features/profile/server/queries";
import { ExerciseImage } from "@/features/training/components/exercise-image";
import { weekBounds } from "@/features/training/domain/schedule";
import { startWorkoutAction } from "@/features/training/server/actions";
import { ensurePlanned, getActiveSession, getPlannedRange, getTemplateByCode } from "@/features/training/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";
import { addLocalDays, todayLocal } from "@/lib/dates/local-date";
import { cn } from "@/lib/utils/cn";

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
  const { start, end } = weekBounds(today);
  await ensurePlanned(session.userId, start, 14);
  const [goal, week, active] = await Promise.all([
    getGoalFor(session.userId, today),
    getPlannedRange(session.userId, start, addLocalDays(end, 7)),
    getActiveSession(session.userId),
  ]);
  const todays = week.find((p) => p.plannedDate === today && p.status !== "skipped");
  const next = week.find((p) => p.plannedDate > today && p.status !== "skipped" && p.status !== "completed");
  const template = todays ? await getTemplateByCode(todays.template.code) : null;
  const name = profile?.displayName || session.name;

  return (
    <Screen title={`${greetingFor(now.getHours())}${name ? `, ${name}` : ""}`} subtitle={format(now, "EEEE, d MMMM")}>
      <InstallHint />

      {/* Training */}
      {active ? (
        <Card className="border-accent/60 bg-accent-soft/40">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-accent">In progress</p>
          <CardTitle className="mt-1 text-xl">{active.templateName}</CardTitle>
          <Link href={`/train/session/${active.id}`} className="mt-3 block">
            <Button size="lg" full>Continue workout</Button>
          </Link>
        </Card>
      ) : todays && template ? (
        <Card className="border-accent/60">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-accent">{todays.status === "completed" ? "Done today" : "Today"}</p>
          <CardTitle className="mt-1 text-xl">{template.name}</CardTitle>
          <CardHint className="mt-0.5">{template.focus}{todays.plannedTime ? ` · around ${todays.plannedTime.slice(0, 5)}` : ""}</CardHint>
          <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {template.exercises.map((e) => (
              <li key={e.id} className="w-20 shrink-0">
                <ExerciseImage images={e.exercise.images.slice(0, 1)} alt="" className="h-16 w-20" sizes="80px" />
                <p className="mt-1 line-clamp-2 text-[11px] leading-tight text-fg-muted">{e.exercise.name}</p>
              </li>
            ))}
          </ul>
          {todays.status === "completed" ? (
            <CardHint className="mt-2 text-accent">
              Session completed.{" "}
              {todays.session ? <Link href={`/train/session/${todays.session.id}`} className="underline">Review</Link> : null}
            </CardHint>
          ) : (
            <form action={startWorkoutAction} className="mt-3 flex gap-2">
              <input type="hidden" name="plannedWorkoutId" value={todays.id} />
              <Button type="submit" size="lg" className="flex-1">Start workout</Button>
              <Link href={`/train/planned/${todays.id}`} className="flex min-h-13 items-center rounded-control border border-border px-4 text-[15px] font-semibold">Move</Link>
            </form>
          )}
        </Card>
      ) : (
        <Card>
          <p className="text-[12px] font-semibold uppercase tracking-wide text-fg-muted">Rest day</p>
          <CardTitle className="mt-1 text-xl">Recover</CardTitle>
          <CardHint className="mt-0.5">
            {next ? `Next: ${next.template.name} on ${format(new Date(`${next.plannedDate}T12:00:00`), "EEEE")}.` : "Nothing scheduled this week."}
          </CardHint>
          <Link href="/train" className="mt-3 flex items-center gap-1 text-[14px] text-accent">
            See the plan <ChevronRight className="size-4" aria-hidden />
          </Link>
        </Card>
      )}

      {/* Week strip */}
      <Card className="py-3">
        <ul className="grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: 7 }, (_, i) => addLocalDays(start, i)).map((date) => {
            const items = week.filter((p) => p.plannedDate === date);
            const isToday = date === today;
            const d = new Date(`${date}T12:00:00`);
            const main = items[0];
            return (
              <li key={date} className={cn("rounded-control py-1", isToday && "bg-accent-soft")}>
                <p className="text-[10px] font-medium uppercase text-fg-muted">{format(d, "EEEEE")}</p>
                <p className={cn("text-[15px] font-semibold tabular", isToday && "text-accent")}>{format(d, "d")}</p>
                <p className={cn("mt-0.5 text-[10px] leading-tight", main?.status === "completed" ? "text-accent" : main?.status === "skipped" ? "text-fg-muted line-through" : "text-fg-muted")}>
                  {main ? shortName(main.template.name) : "–"}
                </p>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Nutrition */}
      <Card>
        <div className="flex items-baseline justify-between">
          <CardTitle>Nutrition targets</CardTitle>
          <Link href="/settings" className="text-[13px] text-accent">Edit</Link>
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
        <CardHint className="mt-3">Food logging and remaining-macro tracking are being built next.</CardHint>
      </Card>
    </Screen>
  );
}

function shortName(name: string): string {
  return name.replace("Lower", "Low").replace("Upper", "Up");
}

function Metric({ label, value, primary = false }: { label: string; value: string; primary?: boolean }) {
  return (
    <div className={cn("rounded-control p-3", primary ? "bg-accent-soft" : "bg-surface-raised")}>
      <dt className="text-[11px] font-medium uppercase tracking-wide text-fg-muted">{label}</dt>
      <dd className={cn("font-semibold text-fg", primary ? "text-2xl" : "text-xl")}>{value}</dd>
    </div>
  );
}
