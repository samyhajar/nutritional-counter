import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { ExerciseImage } from "@/features/training/components/exercise-image";
import { adherence, weekBounds } from "@/features/training/domain/schedule";
import { startWorkoutAction } from "@/features/training/server/actions";
import { ensurePlanned, getActiveSession, getPlannedRange, listActiveRules, listSessions, listTemplates } from "@/features/training/server/queries";
import { getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { addLocalDays, todayLocal } from "@/lib/dates/local-date";
import { getI18n, type I18n } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/t";
import { cn } from "@/lib/utils/cn";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("train.title") };
}

export default async function TrainPage() {
  const session = await requireUserPage();
  const [i18n, profile] = await Promise.all([getI18n(), getProfile(session.userId)]);
  const { t } = i18n;
  const today = todayLocal(profile?.timezone ?? "Europe/Vienna");
  const { start } = weekBounds(today);
  const end = addLocalDays(start, 13);
  const [planned, active, templates, recent, rules] = await Promise.all([
    ensurePlanned(session.userId, start, 14).then(() => getPlannedRange(session.userId, start, end)),
    getActiveSession(session.userId),
    listTemplates(session.userId),
    listSessions(session.userId, 5),
    listActiveRules(session.userId, today),
  ]);
  const thisWeek = planned.filter((p) => p.plannedDate <= addLocalDays(start, 6));
  const nextWeek = planned.filter((p) => p.plannedDate > addLocalDays(start, 6));
  const week = adherence(thisWeek);
  const todays = planned.filter((p) => p.plannedDate === today && p.status !== "skipped");
  const weekSummary = Array.from({ length: 7 }, (_, i) => {
    const names = rules.filter((r) => r.weekday === i + 1).map((r) => templates.find((x) => x.id === r.templateId)?.name ?? "?");
    return `${t(`weekday.short.${i + 1}` as MessageKey)} ${names.length ? names.join("+") : t("weekday.rest")}`;
  }).join(" · ");

  return (
    <Screen title={t("train.title")} subtitle={week.planned ? t("train.weekDone", { done: week.completed, planned: week.planned }) : t("train.noneThisWeek")}>
      {active ? (
        <Card className="border-accent">
          <CardTitle>{t("train.inProgress")}</CardTitle>
          <CardHint className="mt-1">
            {active.templateName} · {t("train.started", { time: format(active.startedAt, "HH:mm") })}
          </CardHint>
          <Link href={`/train/session/${active.id}`} className="mt-3 block">
            <Button size="lg" full>
              {t("today.continueWorkout")}
            </Button>
          </Link>
        </Card>
      ) : todays.length ? (
        todays.map((p) => (
          <Card key={p.id} className="border-accent">
            <CardTitle>{t("train.todayIs", { name: p.template.name })}</CardTitle>
            <CardHint className="mt-1">
              {p.template.focus} · {p.plannedTime ? t("today.around", { time: p.plannedTime.slice(0, 5) }) : t("train.anyTime")}
              {p.variant === "short" ? ` · ${t("train.shortVersion")}` : ""}
            </CardHint>
            {p.status === "completed" ? (
              <CardHint className="mt-2 text-accent">
                {t("train.completed")}{" "}
                {p.session ? (
                  <Link href={`/train/session/${p.session.id}`} className="underline">
                    {t("train.viewSession")}
                  </Link>
                ) : null}
              </CardHint>
            ) : (
              <form action={startWorkoutAction} className="mt-3 flex gap-2">
                <input type="hidden" name="plannedWorkoutId" value={p.id} />
                <Button type="submit" size="lg" className="flex-1">
                  {t("train.start", { name: p.template.name })}
                </Button>
                <Link href={`/train/planned/${p.id}`} className="flex min-h-13 items-center rounded-control border border-border px-4 text-[15px] font-semibold">
                  {t("today.move")}
                </Link>
              </form>
            )}
          </Card>
        ))
      ) : (
        <Card>
          <CardTitle>{t("train.restDay")}</CardTitle>
          <CardHint className="mt-1">{t("train.restHint")}</CardHint>
          <details className="mt-2 text-[13px]">
            <summary className="cursor-pointer text-accent">{t("train.trainAnyway")}</summary>
            <div className="mt-2 flex flex-wrap gap-2">
              {templates.map((tp) => (
                <form key={tp.id} action={startWorkoutAction}>
                  <input type="hidden" name="templateCode" value={tp.code} />
                  <Button type="submit" variant="secondary" size="sm">
                    {tp.name}
                  </Button>
                </form>
              ))}
            </div>
          </details>
        </Card>
      )}

      <Card>
        <CardTitle>{t("train.thisWeek")}</CardTitle>
        <WeekList items={thisWeek} today={today} i18n={i18n} />
        <CardTitle className="mt-4">{t("train.nextWeek")}</CardTitle>
        <WeekList items={nextWeek} today={today} i18n={i18n} />
      </Card>

      <Card>
        <CardTitle>{t("train.plan")}</CardTitle>
        <CardHint className="mt-1">
          {rules.length ? weekSummary : t("train.noDays")}.{" "}
          <Link href="/settings#schedule" className="text-accent underline">
            {t("train.changeDays")}
          </Link>
          . {t("train.planHint")}
        </CardHint>
        <ul className="mt-3 flex flex-col divide-y divide-border">
          {templates.map((tp) => (
            <li key={tp.id}>
              <Link href={`/train/plan/${tp.code}`} className="flex items-center gap-3 py-3">
                <div className="flex -space-x-3 rtl:space-x-reverse">
                  {tp.exercises.slice(0, 3).map((e) => (
                    <ExerciseImage key={e.id} images={e.exercise.images.slice(0, 1)} alt="" className="size-10 rounded-full border-2 border-surface" sizes="40px" />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{tp.name}</p>
                  <p className="truncate text-[13px] text-fg-muted">{tp.exercises.map((e) => e.exercise.name).join(" · ")}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/train/library" className="mt-3 block rounded-control border border-border px-3 py-2.5 text-[14px]">
          <span className="font-semibold text-accent">{t("train.library")}</span>
          <span className="block text-[12px] text-fg-muted">{t("train.libraryHint")}</span>
        </Link>
      </Card>

      <Card>
        <div className="flex items-baseline justify-between">
          <CardTitle>{t("train.recent")}</CardTitle>
          <Link href="/train/history" className="text-[13px] text-accent">
            {t("common.all")}
          </Link>
        </div>
        {recent.length ? (
          <ul className="mt-2 flex flex-col divide-y divide-border text-[14px]">
            {recent.map((s) => (
              <li key={s.id}>
                <Link href={`/train/session/${s.id}`} className="flex items-center justify-between py-2">
                  <span>{s.templateName}</span>
                  <span className="text-fg-muted tabular">
                    {s.localDate}
                    {s.status === "active" ? ` · ${t("common.active")}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <CardHint className="mt-1">
            {t("train.noSessions")}{" "}
            <Link href="/train/log-past" className="text-accent underline">
              {t("train.logPast")}
            </Link>{" "}
            {t("train.logPastIf")}
          </CardHint>
        )}
        {recent.length ? (
          <Link href="/train/log-past" className="mt-2 block text-[13px] text-accent">
            {t("train.logPast")}
          </Link>
        ) : null}
      </Card>
    </Screen>
  );
}

function WeekList({ items, today, i18n }: { items: Awaited<ReturnType<typeof getPlannedRange>>; today: string; i18n: I18n }) {
  const { t, dateLocale } = i18n;
  if (items.length === 0) return <CardHint className="mt-1">{t("train.nothingPlanned")}</CardHint>;
  return (
    <ul className="mt-2 flex flex-col divide-y divide-border">
      {items.map((p) => {
        const d = new Date(`${p.plannedDate}T12:00:00`);
        const isToday = p.plannedDate === today;
        return (
          <li key={p.id}>
            <Link href={`/train/planned/${p.id}`} className="flex items-center gap-3 py-2">
              <div className={cn("w-12 shrink-0 text-center", isToday && "text-accent")}>
                <p className="text-[11px] font-medium uppercase">{format(d, "EEE", { locale: dateLocale })}</p>
                <p className="text-lg font-semibold leading-tight tabular">{format(d, "d", { locale: dateLocale })}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{p.template.name}</p>
                <p className="text-[12px] text-fg-muted">
                  {p.plannedTime ? p.plannedTime.slice(0, 5) : ""}
                  {p.status === "moved" ? ` · ${t("train.movedFrom", { date: p.originalDate })}` : ""}
                  {p.variant === "short" ? ` · ${t("train.short")}` : ""}
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium",
                  p.status === "completed" ? "bg-accent-soft text-accent" : p.status === "skipped" ? "bg-surface-raised text-fg-muted line-through" : "bg-surface-raised text-fg-muted",
                )}
              >
                {t(`status.${p.status}`)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
