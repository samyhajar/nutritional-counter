import type { Metadata } from "next";
import Link from "next/link";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardLabel, CardText, CardTitle } from "@/components/ui/card";
import { InstallHint } from "@/components/pwa/install-hint";
import { CheckinCard } from "@/features/checkin/components/checkin-card";
import { toCheckinLike } from "@/features/checkin/server/queries";
import { getCheckin } from "@/features/checkin/server/queries";
import { pickProteinMeal, recommend } from "@/features/nutrition/domain/recommendations";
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
import { getI18n } from "@/lib/i18n/server";
import { cn } from "@/lib/utils/cn";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("nav.today") };
}

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const session = await requireUserPage();
  const [{ t, dateLocale }, profile, sp] = await Promise.all([getI18n(), getProfile(session.userId), searchParams]);
  const timezone = profile?.timezone ?? "Europe/Vienna";
  const now = new TZDate(new Date(), timezone);
  const today = todayLocal(timezone);
  const { start, end } = weekBounds(today);
  // Every read runs concurrently; only the planned range waits for the upsert it depends on.
  const [day, week, active, meals, checkin] = await Promise.all([
    getDay(session.userId, today),
    ensurePlanned(session.userId, start, 14).then(() => getPlannedRange(session.userId, start, addLocalDays(end, 7))),
    getActiveSession(session.userId),
    listSavedMeals(session.userId),
    getCheckin(session.userId, today),
  ]);
  const slotNow = defaultSlotFor(now.getHours());
  const todays = week.find((p) => p.plannedDate === today && p.status !== "skipped");
  const next = week.find((p) => p.plannedDate > today && p.status !== "skipped" && p.status !== "completed");
  const template = todays ? await getTemplateById(session.userId, todays.templateId) : null;
  const name = profile?.displayName || session.name;
  const hour = now.getHours();
  const tomorrow = week.find((p) => p.plannedDate === addLocalDays(today, 1) && p.status !== "skipped" && p.status !== "completed");
  const reco = recommend({
    hour,
    entriesCount: day.entries.length,
    kcal: day.kcal,
    protein: day.protein,
    proteinMeal: pickProteinMeal(meals.map((m) => ({ id: m.id, name: m.name, proteinG: m.totals.proteinG ?? 0, kcal: m.totals.kcal ?? 0 }))),
    todayWorkout: todays ? { name: todays.template.name, completed: todays.status === "completed" } : null,
    tomorrowWorkout: tomorrow ? { name: tomorrow.template.name } : null,
    checkin: checkin ? toCheckinLike(checkin) : null,
  });
  const recoMeal = reco?.logMealId ? meals.find((m) => m.id === reco.logMealId) : undefined;
  const greeting = hour < 5 ? t("today.stillUp") : hour < 11 ? t("today.morning") : hour < 17 ? t("today.afternoon") : t("today.evening");

  return (
    // The date is the title (a fact first); the greeting is the sub-line.
    <Screen title={format(now, "EEEE d MMMM", { locale: dateLocale })} subtitle={`${greeting}${name ? `, ${name}` : ""}`}>
      <InstallHint />

      {/* Training */}
      {active ? (
        <Card className="border-accent bg-accent-soft">
          <CardLabel>{t("today.inProgress")}</CardLabel>
          <CardTitle className="mt-1 text-[22px]">{active.templateName}</CardTitle>
          <Link href={`/train/session/${active.id}`} className="btn btn-primary btn-lg mt-4 w-full">
            {t("today.continueWorkout")}
          </Link>
        </Card>
      ) : todays && template ? (
        <Card className={todays.status === "completed" ? undefined : "bg-accent-soft"}>
          <CardLabel>{todays.status === "completed" ? t("today.doneToday") : t("today.today")}</CardLabel>
          <CardTitle className="mt-1 text-[22px]">{template.name}</CardTitle>
          <CardHint className="mt-1">
            {template.focus}
            {todays.plannedTime ? ` · ${t("today.around", { time: todays.plannedTime.slice(0, 5) })}` : ""}
          </CardHint>
          <ul className="mt-4 flex gap-3 overflow-x-auto pb-1">
            {template.exercises.map((e) => (
              <li key={e.id} className="w-20 shrink-0">
                <ExerciseImage images={e.exercise.images.slice(0, 1)} alt="" className="h-16 w-20" sizes="80px" />
                <p className="mt-1.5 line-clamp-2 text-[13px] leading-tight text-fg-muted">{e.exercise.name}</p>
              </li>
            ))}
          </ul>
          {todays.status === "completed" ? (
            <CardText className="mt-3">
              {t("today.sessionCompleted")}{" "}
              {todays.session ? (
                <Link href={`/train/session/${todays.session.id}`} className="link">
                  {t("today.review")}
                </Link>
              ) : null}
            </CardText>
          ) : (
            <form action={startWorkoutAction} className="mt-4 flex gap-2">
              <input type="hidden" name="plannedWorkoutId" value={todays.id} />
              <Button type="submit" size="lg" className="flex-1">
                {t("today.startWorkout")}
              </Button>
              <Link href={`/train/planned/${todays.id}`} className="btn btn-secondary btn-lg">
                {t("today.move")}
              </Link>
            </form>
          )}
        </Card>
      ) : (
        <Card>
          <CardLabel>{t("today.today")}</CardLabel>
          <CardTitle className="mt-1 text-[22px]">{t("today.restDay")}</CardTitle>
          <CardHint className="mt-1">
            {next ? t("today.next", { name: next.template.name, day: format(new Date(`${next.plannedDate}T12:00:00`), "EEEE", { locale: dateLocale }) }) : t("today.nothingScheduled")}
          </CardHint>
          <p className="mt-3">
            <Link href="/train" className="link">
              {t("today.seePlan")}
            </Link>
          </p>
        </Card>
      )}

      {reco ? (
        <Card>
          <CardLabel>{t("reco.title")}</CardLabel>
          <CardText className="mt-1">{t(reco.key, reco.params)}</CardText>
          {recoMeal ? (
            <form action={logSavedMealAction} className="mt-3">
              <input type="hidden" name="mealId" value={recoMeal.id} />
              <input type="hidden" name="date" value={today} />
              <input type="hidden" name="slot" value={recoMeal.defaultSlot ?? slotNow} />
              <Button type="submit" variant="secondary">
                {t("reco.logMeal", { name: recoMeal.name })}
              </Button>
            </form>
          ) : null}
        </Card>
      ) : null}

      <CheckinCard checkin={checkin} date={today} error={sp.error === "checkin"} />

      {/* Week strip */}
      <Card className="px-2 py-3">
        <ul className="grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: 7 }, (_, i) => addLocalDays(start, i)).map((date) => {
            const items = week.filter((p) => p.plannedDate === date);
            const isToday = date === today;
            const d = new Date(`${date}T12:00:00`);
            const main = items[0];
            return (
              <li key={date} className={cn("rounded-panel py-1.5", isToday && "bg-accent-soft")}>
                <p className="text-[13px] font-medium text-fg-muted">{format(d, "EEEEE", { locale: dateLocale })}</p>
                <p className="text-[16px] font-medium tabular">{format(d, "d", { locale: dateLocale })}</p>
                <p className={cn("mt-0.5 text-[13px] leading-tight", main?.status === "completed" ? "font-medium text-ok" : main?.status === "skipped" ? "text-fg-muted line-through" : "text-fg-muted")}>
                  {main ? shortName(main.template.name) : "–"}
                </p>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Nutrition */}
      <Card>
        <div className="flex items-baseline justify-between gap-3">
          <CardTitle>{t("today.nutrition")}</CardTitle>
          <Link href={`/food?date=${today}`} className="link text-[14px]">
            {t("today.diary")}
          </Link>
        </div>
        <div className="mt-4">
          <MacroSummary protein={day.protein} kcal={day.kcal} carbs={day.carbs} fat={day.fat} incomplete={day.totals.incomplete} />
        </div>
        <CardText className="mt-4">
          {day.entries.length === 0 ? t("today.nothingLogged") : day.protein && day.protein.remaining > 0 ? t("today.proteinToGo", { grams: Math.round(day.protein.remaining) }) : t("today.proteinReached")}
        </CardText>
        <div className="mt-4 flex gap-2">
          <Link href={`/food/add?date=${today}&slot=${slotNow}`} className={cn("btn flex-1", active || (todays && todays.status !== "completed") ? "btn-secondary" : "btn-primary")}>
            {t("today.logFood")}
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
