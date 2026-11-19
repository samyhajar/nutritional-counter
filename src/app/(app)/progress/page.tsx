import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardText, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { checkinAverages } from "@/features/checkin/domain/recovery";
import { listCheckins, toCheckinLike } from "@/features/checkin/server/queries";
import { BarChart } from "@/features/progress/components/bar-chart";
import { LineChart } from "@/features/progress/components/line-chart";
import { lastPerDay, nextMilestone, nutritionSummary, rollingAverage, trainingWeeks, weekStreak, weeklyRate } from "@/features/progress/domain/trend";
import { countFinishedSessions, listFinishedSessionDates, listGoalsUntil, listNutritionDays, listPerformedExercises, listPlannedStatuses, listStrengthHistory, listWeights } from "@/features/progress/server/queries";
import { logWeightAction } from "@/features/profile/server/actions";
import { getProfile } from "@/features/profile/server/queries";
import { weekBounds } from "@/features/training/domain/schedule";
import { requireUserPage } from "@/lib/auth/server";
import { addLocalDays, todayLocal, type LocalDate } from "@/lib/dates/local-date";
import { getI18n } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/t";
import { cn } from "@/lib/utils/cn";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("progress.title") };
}

const RANGES = { "4w": 28, "8w": 56, "12w": 84 } as const;
type RangeKey = keyof typeof RANGES;
const TRAINING_WEEKS = 8;

export default async function ProgressPage({ searchParams }: PageProps<"/progress">) {
  const session = await requireUserPage();
  const [{ t, dateLocale }, profile, sp] = await Promise.all([getI18n(), getProfile(session.userId), searchParams]);
  const today = todayLocal(profile?.timezone ?? "Europe/Vienna");
  const range: RangeKey = typeof sp.range === "string" && sp.range in RANGES ? (sp.range as RangeKey) : "8w";
  const weightFrom = addLocalDays(today, 1 - RANGES[range]);
  const nutritionFrom = addLocalDays(today, -29);
  const { start: thisWeek } = weekBounds(today);
  const trainingFrom = addLocalDays(thisWeek, -7 * (TRAINING_WEEKS - 1));
  const trainingTo = addLocalDays(thisWeek, 6);

  const [allWeights, nutritionDays, goals, planned, sessionDates, totalSessions, performed, checkins] = await Promise.all([
    listWeights(session.userId, weightFrom, today),
    listNutritionDays(session.userId, nutritionFrom, today),
    listGoalsUntil(session.userId, today),
    listPlannedStatuses(session.userId, trainingFrom, trainingTo),
    listFinishedSessionDates(session.userId, trainingFrom, trainingTo),
    countFinishedSessions(session.userId),
    listPerformedExercises(session.userId),
    listCheckins(session.userId, addLocalDays(today, -6), today),
  ]);
  const recovery = checkinAverages(checkins.map(toCheckinLike));
  const chosenSlug = typeof sp.exercise === "string" ? sp.exercise : undefined;
  const chosen = performed.find((p) => p.exercise.slug === chosenSlug) ?? performed[0];
  const strength = chosen ? await listStrengthHistory(session.userId, chosen.exercise.id) : [];

  const day = (d: LocalDate) => new Date(`${d}T12:00:00`);
  const short = (d: LocalDate) => format(day(d), "d MMM", { locale: dateLocale });
  const long = (d: LocalDate) => format(day(d), "EEE d MMM", { locale: dateLocale });
  const fmt1 = (n: number) => n.toFixed(1);

  // Body weight: one point per day (the last measurement of that day)
  const weights = lastPerDay(allWeights);
  const trend = rollingAverage(weights, 7);
  const rate = weeklyRate(weights, 28, today);
  const latest = weights[weights.length - 1] ?? null;
  const trendNow = trend[trend.length - 1] ?? null;
  const weightTicks = spreadDates(weightFrom, today, 4).map((d) => ({ date: d, label: short(d) }));

  // Nutrition
  const n30 = nutritionSummary(nutritionDays, goals, nutritionFrom, today);
  const n7 = nutritionSummary(nutritionDays, goals, addLocalDays(today, -6), today);
  const bars = n30.days.map((d) => ({ date: d.date, value: d.logged ? d.kcal : null, target: d.targetKcal }));
  const barTicks = spreadDates(nutritionFrom, today, 4).map((d) => ({ date: d, label: short(d) }));

  // Training
  const weeks = trainingWeeks(planned, sessionDates, trainingFrom, TRAINING_WEEKS);
  const streak = weekStreak(weeks);
  const plannedTotal = weeks.reduce((a, w) => a + w.planned, 0);
  const doneTotal = weeks.reduce((a, w) => a + w.completed, 0);
  const milestone = nextMilestone(totalSessions);

  return (
    <Screen title={t("progress.title")}>
      {sp.error === "weight" ? (
        <p role="alert" className="field-error px-2">
          {t("progress.weightInvalid")}
        </p>
      ) : null}

      <Card>
        <CardTitle>{t("progress.bodyWeight")}</CardTitle>
        <nav aria-label={t("progress.range")} className="mt-3 flex gap-2">
          {(Object.keys(RANGES) as RangeKey[]).map((key) => (
            <Link
              key={key}
              href={{ pathname: "/progress", query: { ...(chosen ? { exercise: chosen.exercise.slug } : {}), range: key } }}
              aria-current={key === range ? "true" : undefined}
              className="chip flex-1"
            >
              {t(`progress.range.${key}` as MessageKey)}
            </Link>
          ))}
        </nav>
        {latest ? (
          <>
            <p className="mt-4 t-stat">
              {fmt1(latest.value)} <span className="text-[16px] font-normal tracking-normal text-fg-muted">{t("unit.kg")}</span>
            </p>
            <CardHint className="mt-2">
              {long(latest.date)}
              {trendNow ? ` · ${t("progress.trendNow", { weight: fmt1(trendNow.value) })}` : ""}
            </CardHint>
            <CardHint className="mt-0.5">{rate === null ? t("progress.rateUnknown") : t("progress.ratePerWeek", { rate: `${rate > 0 ? "+" : ""}${rate.toFixed(2)}` })}</CardHint>
            <LineChart
              className="mt-4"
              points={weights}
              line={trend}
              from={weightFrom}
              to={today}
              xLabels={weightTicks}
              dateLabels={Object.fromEntries(weights.map((w) => [w.date, long(w.date)]))}
              unit={t("unit.kg")}
              decimals={1}
              pointsLabel={t("progress.measurements")}
              lineLabel={t("progress.trend7")}
            />
            <details className="mt-2 text-[14px]">
              <summary className="link inline-flex min-h-11 cursor-pointer list-none items-center">{t("progress.showValues")}</summary>
              <table className="mt-1 w-full tabular">
                <thead className="text-start text-fg-muted">
                  <tr>
                    <th className="py-1.5 text-start font-medium">{t("common.date")}</th>
                    <th className="py-1.5 text-end font-medium">{t("progress.measurements")}</th>
                    <th className="py-1.5 text-end font-medium">{t("progress.trend7")}</th>
                  </tr>
                </thead>
                <tbody>
                  {weights.map((w, i) => (
                    <tr key={`${w.date}-${i}`} className="border-t border-border">
                      <td className="py-1.5">{long(w.date)}</td>
                      <td className="py-1.5 text-end">{fmt1(w.value)}</td>
                      <td className="py-1.5 text-end">{trend[i] ? fmt1(trend[i].value) : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        ) : (
          <CardText className="mt-3">{t("progress.weightEmpty")}</CardText>
        )}
        {/* Keyed on the data so the uncontrolled inputs reset after each log instead of keeping the last values across the soft navigation. */}
        <form key={`${weights.length}-${latest?.date ?? ""}`} action={logWeightAction} className="mt-5 grid grid-cols-[6rem_1fr_auto] items-end gap-2">
          <Field label={t("progress.weightKg")} htmlFor="weightKg">
            <Input id="weightKg" name="weightKg" type="number" step="0.1" min={20} max={400} inputMode="decimal" required placeholder={latest ? fmt1(latest.value) : "70.0"} />
          </Field>
          <Field label={t("common.date")} htmlFor="weightDate">
            <Input id="weightDate" name="date" type="date" defaultValue={today} max={today} />
          </Field>
          <Button type="submit" variant="secondary" size="lg" className="px-4">
            {t("progress.logWeight")}
          </Button>
        </form>
      </Card>

      <Card>
        <CardTitle>{t("progress.strength")}</CardTitle>
        <CardText className="mt-1">{t("progress.strengthHint")}</CardText>
        {chosen ? (
          <>
            <form method="get" action="/progress" className="mt-4 flex items-end gap-2">
              <input type="hidden" name="range" value={range} />
              <div className="min-w-0 flex-1">
                <Field label={t("progress.exercise")} htmlFor="exercise">
                  <Select id="exercise" name="exercise" defaultValue={chosen.exercise.slug}>
                    {performed.map((p) => (
                      <option key={p.exercise.id} value={p.exercise.slug}>
                        {p.exercise.name} · {p.sessions === 1 ? t("progress.sessionOne") : t("progress.sessionsCount", { n: p.sessions })}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Button type="submit" variant="secondary" size="lg" className="px-4">
                {t("progress.show")}
              </Button>
            </form>
            {strength.length ? (
              <>
                <LineChart
                  className="mt-4"
                  points={strength.flatMap((s) => (s.e1Rm === null ? [] : [{ date: s.date, value: s.e1Rm }]))}
                  line={strength.flatMap((s) => (s.e1Rm === null ? [] : [{ date: s.date, value: s.e1Rm }]))}
                  from={strength[0]!.date}
                  to={strength.length > 1 ? strength[strength.length - 1]!.date : addLocalDays(strength[0]!.date, 1)}
                  xLabels={spreadDates(strength[0]!.date, strength[strength.length - 1]!.date, 3).map((d) => ({ date: d, label: short(d) }))}
                  dateLabels={Object.fromEntries(strength.map((s) => [s.date, long(s.date)]))}
                  unit={t("unit.kg")}
                  decimals={1}
                  pointsLabel={t("progress.e1rm")}
                />
                <p className="mt-4 t-label">{t("progress.lastSessions")}</p>
                <ul className="mt-1 flex flex-col divide-y divide-border text-[16px] tabular">
                  {[...strength].reverse().slice(0, 5).map((s) => (
                    <li key={s.sessionId}>
                      <Link href={`/train/session/${s.sessionId}`} className="row-link -mx-2 flex min-h-12 items-center justify-between gap-3 rounded-panel px-2 py-2">
                        <span>{long(s.date)}</span>
                        <span className="text-[14px] text-fg-muted">
                          {s.bestWeightKg !== null && s.bestReps !== null ? t("progress.bestSet", { weight: s.bestWeightKg, reps: s.bestReps }) : t("common.none")}
                          {s.e1Rm !== null ? ` · ${t("progress.e1rm")} ${fmt1(s.e1Rm)}` : ""}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <CardText className="mt-3">{t("progress.noStrength")}</CardText>
            )}
          </>
        ) : (
          <CardText className="mt-3">{t("progress.noStrength")}</CardText>
        )}
      </Card>

      <Card>
        <CardTitle>{t("progress.nutrition")}</CardTitle>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[
            { label: t("progress.last7"), s: n7 },
            { label: t("progress.last30"), s: n30 },
          ].map(({ label, s }) => (
            <div key={label} className="rounded-panel border border-border bg-surface-raised p-3 text-[14px]">
              <p className="text-[16px] font-medium">{label}</p>
              <p className="text-fg-muted">{t("progress.daysLogged", { logged: s.daysLogged, days: s.daysInRange })}</p>
              {s.avgKcal !== null && s.avgProteinG !== null ? (
                <>
                  <p className="mt-2 tabular">{t("progress.avgKcal", { kcal: Math.round(s.avgKcal) })}</p>
                  <p className="tabular">{t("progress.avgProtein", { protein: Math.round(s.avgProteinG) })}</p>
                  {s.comparableDays ? (
                    <>
                      <p className="mt-2 text-fg-muted">{t("progress.proteinHit", { n: s.proteinHitDays, total: s.comparableDays })}</p>
                      <p className="text-fg-muted">{t("progress.kcalWithin", { n: s.kcalWithinDays, total: s.comparableDays })}</p>
                    </>
                  ) : null}
                </>
              ) : (
                <p className="mt-2 text-fg-muted">{t("progress.noNutrition")}</p>
              )}
            </div>
          ))}
        </div>
        {n30.daysLogged ? (
          <>
            <p className="mt-4 t-label">{t("progress.kcalPerDay")}</p>
            <BarChart
              className="mt-1"
              bars={bars}
              xLabels={barTicks}
              dateLabels={Object.fromEntries(n30.days.map((d) => [d.date, long(d.date)]))}
              unit={t("unit.kcal")}
              valueLabel={t("unit.kcal")}
              targetLabel={t("progress.target")}
              notLoggedLabel={t("progress.notLogged")}
            />
          </>
        ) : null}
      </Card>

      <Card>
        <CardTitle>{t("progress.recovery")}</CardTitle>
        {recovery.count ? (
          <>
            <CardHint className="mt-1">{t("progress.checkins", { n: recovery.count })}</CardHint>
            <CardText className="mt-2 tabular">
              {t("progress.avgEnergy", { v: recovery.energy ?? 0 })} · {t("progress.avgSoreness", { v: recovery.soreness ?? 0 })} · {t("progress.avgSleep", { v: recovery.sleepQuality ?? 0 })}
              {recovery.sleepHours !== null ? ` · ${t("progress.avgSleepHours", { v: recovery.sleepHours })}` : ""}
            </CardText>
          </>
        ) : (
          <CardText className="mt-1">{t("progress.noCheckins")}</CardText>
        )}
      </Card>

      <Card>
        <CardTitle>{t("progress.training")}</CardTitle>
        <CardHint className="mt-1">{t("progress.weeksDone", { done: doneTotal, planned: plannedTotal, weeks: TRAINING_WEEKS })}</CardHint>
        <CardText className="mt-1 font-medium">{streak ? t("progress.streak", { n: streak }) : t("progress.streakNone")}</CardText>
        <ul className="mt-4 flex flex-col gap-2 text-[14px]">
          {weeks.map((w) => {
            const slots = Math.max(w.planned, w.completed);
            return (
              <li key={w.start} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-fg-muted">{t("progress.weekOf", { date: short(w.start) })}</span>
                <span className="flex flex-1 gap-1" aria-hidden>
                  {Array.from({ length: slots }, (_, i) => (
                    <span key={i} className={cn("h-2.5 w-5 rounded-full", i < w.completed ? "bg-accent" : "bg-ring-track")} />
                  ))}
                </span>
                <span className="tabular text-fg-muted">{t("progress.doneOfPlanned", { done: w.completed, planned: w.planned })}</span>
              </li>
            );
          })}
        </ul>
        <CardHint className="mt-4">
          {t("progress.totalSessions", { n: totalSessions })}
          {" · "}
          {milestone ? t("progress.nextMilestone", { left: milestone - totalSessions, milestone }) : t("progress.allMilestones")}
        </CardHint>
      </Card>
    </Screen>
  );
}

/** `count` evenly spaced dates from `from` to `to`, inclusive of both ends. */
function spreadDates(from: LocalDate, to: LocalDate, count: number): LocalDate[] {
  const span = Math.round((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 86_400_000);
  if (span <= 0) return [from];
  const steps = Math.max(1, count - 1);
  const out: LocalDate[] = [];
  for (let i = 0; i <= steps; i++) out.push(addLocalDays(from, Math.round((span * i) / steps)));
  return Array.from(new Set(out));
}
