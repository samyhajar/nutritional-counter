import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { ExerciseImage } from "@/features/training/components/exercise-image";
import { adherence, WEEKDAY_NAMES, weekBounds } from "@/features/training/domain/schedule";
import { startWorkoutAction } from "@/features/training/server/actions";
import { ensurePlanned, getActiveSession, getPlannedRange, listActiveRules, listSessions, listTemplates } from "@/features/training/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { addLocalDays, todayLocal } from "@/lib/dates/local-date";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = { title: "Train" };

const STATUS_LABEL: Record<string, string> = { planned: "Planned", moved: "Moved", completed: "Done", skipped: "Skipped" };

export default async function TrainPage() {
  const session = await requireUserPage();
  const profile = await getProfile(session.userId);
  const today = todayLocal(profile?.timezone ?? "Europe/Vienna");
  const { start } = weekBounds(today);
  const end = addLocalDays(start, 13);
  await ensurePlanned(session.userId, start, 14);
  const [planned, active, templates, recent, rules] = await Promise.all([
    getPlannedRange(session.userId, start, end),
    getActiveSession(session.userId),
    listTemplates(session.userId),
    listSessions(session.userId, 5),
    listActiveRules(session.userId, today),
  ]);
  const weekSummary = WEEKDAY_NAMES.map((name, i) => {
    const t = rules.filter((r) => r.weekday === i + 1).map((r) => templates.find((x) => x.id === r.templateId)?.name ?? "?");
    return `${name.slice(0, 3)} ${t.length ? t.join("+") : "rest"}`;
  }).join(" · ");
  const thisWeek = planned.filter((p) => p.plannedDate <= addLocalDays(start, 6));
  const nextWeek = planned.filter((p) => p.plannedDate > addLocalDays(start, 6));
  const week = adherence(thisWeek);
  const todays = planned.filter((p) => p.plannedDate === today && p.status !== "skipped");

  return (
    <Screen title="Train" subtitle={week.planned ? `This week: ${week.completed}/${week.planned} sessions done` : "No sessions planned this week"}>
      {active ? (
        <Card className="border-accent">
          <CardTitle>Workout in progress</CardTitle>
          <CardHint className="mt-1">{active.templateName} · started {format(active.startedAt, "HH:mm")}</CardHint>
          <Link href={`/train/session/${active.id}`} className="mt-3 block">
            <Button size="lg" full>
              Continue workout
            </Button>
          </Link>
        </Card>
      ) : todays.length ? (
        todays.map((p) => (
          <Card key={p.id} className="border-accent">
            <CardTitle>Today: {p.template.name}</CardTitle>
            <CardHint className="mt-1">
              {p.template.focus} · {p.plannedTime ? `around ${p.plannedTime.slice(0, 5)}` : "any time"}
              {p.variant === "short" ? " · short version" : ""}
            </CardHint>
            {p.status === "completed" ? (
              <CardHint className="mt-2 text-accent">Completed. {p.session ? <Link href={`/train/session/${p.session.id}`} className="underline">View session</Link> : null}</CardHint>
            ) : (
              <form action={startWorkoutAction} className="mt-3 flex gap-2">
                <input type="hidden" name="plannedWorkoutId" value={p.id} />
                <Button type="submit" size="lg" className="flex-1">
                  Start {p.template.name}
                </Button>
                <Link href={`/train/planned/${p.id}`} className="flex min-h-13 items-center rounded-control border border-border px-4 text-[15px] font-semibold">
                  Move
                </Link>
              </form>
            )}
          </Card>
        ))
      ) : (
        <Card>
          <CardTitle>Rest day</CardTitle>
          <CardHint className="mt-1">Nothing planned today. A walk, mobility or a sauna are all fine; none of them count as a session, and that is the point.</CardHint>
          <details className="mt-2 text-[13px]">
            <summary className="cursor-pointer text-accent">Train anyway</summary>
            <div className="mt-2 flex flex-wrap gap-2">
              {templates.map((t) => (
                <form key={t.id} action={startWorkoutAction}>
                  <input type="hidden" name="templateCode" value={t.code} />
                  <Button type="submit" variant="secondary" size="sm">
                    {t.name}
                  </Button>
                </form>
              ))}
            </div>
          </details>
        </Card>
      )}

      <Card>
        <CardTitle>This week</CardTitle>
        <WeekList items={thisWeek} today={today} />
        <CardTitle className="mt-4">Next week</CardTitle>
        <WeekList items={nextWeek} today={today} />
      </Card>

      <Card>
        <CardTitle>Plan</CardTitle>
        <CardHint className="mt-1">
          {rules.length ? weekSummary : "No training days set yet"}.{" "}
          <Link href="/settings#schedule" className="text-accent underline">Change days</Link>. Tap a workout to edit exercises, sets and reps.
        </CardHint>
        <ul className="mt-3 flex flex-col divide-y divide-border">
          {templates.map((t) => (
            <li key={t.id}>
              <Link href={`/train/plan/${t.code}`} className="flex items-center gap-3 py-3">
                <div className="flex -space-x-3">
                  {t.exercises.slice(0, 3).map((e) => (
                    <ExerciseImage key={e.id} images={e.exercise.images.slice(0, 1)} alt="" className="size-10 rounded-full border-2 border-surface" sizes="40px" />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.name}</p>
                  <p className="truncate text-[13px] text-fg-muted">{t.exercises.map((e) => e.exercise.name).join(" · ")}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <div className="flex items-baseline justify-between">
          <CardTitle>Recent sessions</CardTitle>
          <Link href="/train/history" className="text-[13px] text-accent">
            All
          </Link>
        </div>
        {recent.length ? (
          <ul className="mt-2 flex flex-col divide-y divide-border text-[14px]">
            {recent.map((s) => (
              <li key={s.id}>
                <Link href={`/train/session/${s.id}`} className="flex items-center justify-between py-2">
                  <span>{s.templateName}</span>
                  <span className="text-fg-muted tabular">{s.localDate}{s.status === "active" ? " · active" : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <CardHint className="mt-1">
            No sessions yet. <Link href="/train/log-past" className="text-accent underline">Log a past session</Link> if you trained before the app existed.
          </CardHint>
        )}
        {recent.length ? (
          <Link href="/train/log-past" className="mt-2 block text-[13px] text-accent">
            Log a past session
          </Link>
        ) : null}
      </Card>
    </Screen>
  );
}

function WeekList({ items, today }: { items: Awaited<ReturnType<typeof getPlannedRange>>; today: string }) {
  if (items.length === 0) return <CardHint className="mt-1">Nothing planned.</CardHint>;
  return (
    <ul className="mt-2 flex flex-col divide-y divide-border">
      {items.map((p) => {
        const d = new Date(`${p.plannedDate}T12:00:00`);
        const isToday = p.plannedDate === today;
        return (
          <li key={p.id}>
            <Link href={`/train/planned/${p.id}`} className="flex items-center gap-3 py-2">
              <div className={cn("w-12 shrink-0 text-center", isToday && "text-accent")}>
                <p className="text-[11px] font-medium uppercase">{format(d, "EEE")}</p>
                <p className="text-lg font-semibold leading-tight tabular">{format(d, "d")}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{p.template.name}</p>
                <p className="text-[12px] text-fg-muted">
                  {p.plannedTime ? p.plannedTime.slice(0, 5) : ""}
                  {p.status === "moved" ? ` · moved from ${p.originalDate}` : ""}
                  {p.variant === "short" ? " · short" : ""}
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium",
                  p.status === "completed" ? "bg-accent-soft text-accent" : p.status === "skipped" ? "bg-surface-raised text-fg-muted line-through" : "bg-surface-raised text-fg-muted",
                )}
              >
                {STATUS_LABEL[p.status] ?? p.status}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
