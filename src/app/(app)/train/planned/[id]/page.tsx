import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { startWorkoutAction, updatePlannedWorkoutAction } from "@/features/training/server/actions";
import { getPlannedById } from "@/features/training/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("planned.title") };
}

export default async function PlannedWorkoutPage({ params }: PageProps<"/train/planned/[id]">) {
  const { id } = await params;
  const session = await requireUserPage();
  const { t } = await getI18n();
  const planned = await getPlannedById(session.userId, id);
  if (!planned) notFound();

  return (
    <Screen title={planned.template.name} subtitle={`${planned.plannedDate}${planned.plannedTime ? ` · ${planned.plannedTime.slice(0, 5)}` : ""}`}>
      <Card>
        <CardTitle>{t("planned.status", { status: t(`status.${planned.status}`) })}</CardTitle>
        <CardHint className="mt-1">
          {planned.status === "moved" ? `${t("planned.originally", { date: planned.originalDate })} ` : ""}
          {t("planned.moveHint")}
        </CardHint>
        {planned.session ? (
          <Link href={`/train/session/${planned.session.id}`} className="mt-2 block text-[14px] text-accent underline">
            {t("planned.openLogged")}
          </Link>
        ) : (
          <form action={startWorkoutAction} className="mt-3">
            <input type="hidden" name="plannedWorkoutId" value={planned.id} />
            <Button type="submit" size="lg" full>
              {t("planned.startNow")}
            </Button>
          </form>
        )}
      </Card>

      {planned.status !== "completed" ? (
        <>
          <Card>
            <CardTitle>{t("planned.moveTitle")}</CardTitle>
            <form action={updatePlannedWorkoutAction} className="mt-3 flex flex-col gap-3">
              <input type="hidden" name="plannedWorkoutId" value={planned.id} />
              <input type="hidden" name="action" value="move" />
              <div className="grid grid-cols-2 gap-3">
                <Field label={t("common.date")} htmlFor="date">
                  <Input id="date" name="date" type="date" defaultValue={planned.plannedDate} required />
                </Field>
                <Field label={t("common.time")} htmlFor="time">
                  <Input id="time" name="time" type="time" defaultValue={planned.plannedTime?.slice(0, 5) ?? ""} />
                </Field>
              </div>
              <Field label={t("planned.reason")} htmlFor="reason">
                <Input id="reason" name="reason" placeholder={t("planned.reasonPlaceholder")} maxLength={200} />
              </Field>
              <Button type="submit" variant="secondary" full>
                {t("planned.moveWorkout")}
              </Button>
            </form>
          </Card>

          <Card>
            <CardTitle>{t("planned.shortTitle")}</CardTitle>
            <CardHint className="mt-1">{t("planned.shortHint")}</CardHint>
            <form action={updatePlannedWorkoutAction} className="mt-3 flex gap-2">
              <input type="hidden" name="plannedWorkoutId" value={planned.id} />
              <input type="hidden" name="action" value="variant" />
              <input type="hidden" name="variant" value={planned.variant === "short" ? "full" : "short"} />
              <Button type="submit" variant="secondary" full>
                {planned.variant === "short" ? t("planned.useFull") : t("planned.useShort")}
              </Button>
            </form>
          </Card>

          <Card>
            <form action={updatePlannedWorkoutAction}>
              <input type="hidden" name="plannedWorkoutId" value={planned.id} />
              <input type="hidden" name="action" value={planned.status === "skipped" ? "unskip" : "skip"} />
              <Button type="submit" variant="ghost" full className={planned.status === "skipped" ? "" : "text-danger"}>
                {planned.status === "skipped" ? t("planned.putBack") : t("planned.skip")}
              </Button>
            </form>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
