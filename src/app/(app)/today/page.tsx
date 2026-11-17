import type { Metadata } from "next";
import Link from "next/link";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { ChevronRight } from "lucide-react";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { InstallHint } from "@/components/pwa/install-hint";
import { MacroSummary } from "@/features/nutrition/components/macro-summary";
import { defaultSlotFor } from "@/features/nutrition/domain/entry";
import { logSavedMealAction } from "@/features/nutrition/server/actions";
import { getDay, listSavedMeals } from "@/features/nutrition/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { ExerciseImage } from "@/features/training/components/exercise-image";
import { weekBounds } from "@/features/training/domain/schedule";
import { startWorkoutAction } from "@/features/training/server/actions";
import { ensurePlanned, getActiveSession, getPlannedRange, getTemplateById } from "@/features/training/server/queries";
import { requireUserPage } from "@/lib/auth/server";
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
  const session = await requireUserPage();
  const profile = await getProfile(session.userId);
  const timezone = profile?.timezone ?? "Europe/Vienna";
  const now = new TZDate(new Date(), timezone);
  const today = todayLocal(timezone);
  const { start, end } = weekBounds(today);
  await ensurePlanned(session.userId, start, 14);
  const [day, week, active, meals] = await Promise.all([
    getDay(session.userId, today),
    getPlannedRange(session.userId, start, addLocalDays(end, 7)),
    getActiveSession(session.userId),
    listSavedMeals(session.userId),
  ]);
  const slotNow = defaultSlotFor(now.getHours());
  const todays = week.find((p) => p.plannedDate === today && p.status !== "skipped");
  const next = week.find((p) => p.plannedDate > today && p.status !== "skipped" && p.status !== "completed");
  const template = todays ? await getTemplateById(session.userId, todays.templateId) : null;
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
          <CardTitle>Nutrition</CardTitle>
          <Link href={`/food?date=${today}`} className="text-[13px] text-accent">Diary</Link>
        </div>
        <div className="mt-3">
          <MacroSummary protein={day.protein} kcal={day.kcal} carbs={day.carbs} fat={day.fat} incomplete={day.totals.incomplete} />
        </div>
        <CardHint className="mt-3">
          {day.entries.length === 0
            ? "Nothing logged yet today."
            : day.protein && day.protein.remaining > 0
              ? `${Math.round(day.protein.remaining)} g protein to go.`
              : "Protein target reached."}
        </CardHint>
        <div className="mt-3 flex gap-2">
          <Link href={`/food/add?date=${today}&slot=${slotNow}`} className="flex-1">
            <Button size="md" full>Log food</Button>
          </Link>
          {meals[0] ? (
            <form action={logSavedMealAction} className="flex-1">
              <input type="hidden" name="mealId" value={meals[0].id} />
              <input type="hidden" name="date" value={today} />
              <input type="hidden" name="slot" value={meals[0].defaultSlot ?? "snack"} />
              <Button type="submit" variant="secondary" full className="truncate">
                {meals[0].name}
              </Button>
            </form>
          ) : null}
        </div>
      </Card>
    </Screen>
  );
}

function shortName(name: string): string {
  return name.replace("Lower", "Low").replace("Upper", "Up");
}
