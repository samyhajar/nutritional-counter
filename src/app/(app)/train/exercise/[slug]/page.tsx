import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardText, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { ExerciseImage } from "@/features/training/components/exercise-image";
import { updateExerciseSettingsAction } from "@/features/training/server/actions";
import { getExerciseBySlug, getExerciseHistory, listExercises } from "@/features/training/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/t";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("exercise.title") };
}

export default async function ExercisePage({ params }: PageProps<"/train/exercise/[slug]">) {
  const { slug } = await params;
  const session = await requireUserPage();
  const { t } = await getI18n();
  const ex = await getExerciseBySlug(slug, session.userId);
  if (!ex) notFound();
  const [history, all] = await Promise.all([getExerciseHistory(session.userId, ex.id, 10), listExercises(session.userId)]);
  const subs = ex.substitutions.map((s) => all.find((e) => e.slug === s)).filter((e): e is NonNullable<typeof e> => Boolean(e));
  const muscle = (m: string) => t(`muscle.${m}` as MessageKey);

  return (
    <Screen title={ex.name} subtitle={ex.name !== ex.nameEn ? t("exercise.inEnglish", { name: ex.nameEn }) : (ex.nameDe ?? undefined)}>
      <ExerciseImage images={ex.images} alt={ex.name} className="h-56 w-full rounded-card" animate sizes="(max-width: 640px) 100vw, 512px" instructions={ex.instructions} />
      <CardHint className="px-1">
        {t(`equipment.${ex.equipment}` as MessageKey)} · {ex.primaryMuscles.map(muscle).join(", ")}
        {ex.secondaryMuscles.length ? ` · ${t("exercise.also", { muscles: ex.secondaryMuscles.map(muscle).join(", ") })}` : ""}
        {ex.note ? ` · ${ex.note}` : ""}
      </CardHint>

      <Card>
        <CardTitle>{t("exercise.howTo")}</CardTitle>
        <ul className="mt-2 list-disc space-y-1.5 ps-5 text-[16px]">
          {ex.cues.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        {ex.mistakes.length ? (
          <>
            <CardTitle className="mt-4">{t("exercise.avoid")}</CardTitle>
            <ul className="mt-2 list-disc space-y-1.5 ps-5 text-[16px]">
              {ex.mistakes.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </>
        ) : null}
        {ex.instructions.length ? (
          <details className="mt-3 text-[14px] text-fg-muted">
            <summary className="link inline-flex min-h-11 cursor-pointer list-none items-center">{t("exercise.fullInstructions")}</summary>
            <ol className="mt-1 list-decimal space-y-1.5 ps-5" lang="en" dir="ltr">
              {ex.instructions.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ol>
          </details>
        ) : null}
      </Card>

      {subs.length ? (
        <Card>
          <CardTitle>{t("exercise.busy")}</CardTitle>
          <ul className="mt-3 flex flex-wrap gap-2">
            {subs.map((s) => (
              <li key={s.id}>
                <Link href={`/train/exercise/${s.slug}`} className="chip text-fg">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card>
        <CardTitle>{t("exercise.history")}</CardTitle>
        {history.length ? (
          <ul className="mt-2 flex flex-col divide-y divide-border text-[16px] tabular">
            {history.map((h) => (
              <li key={h.sessionId}>
                <Link href={`/train/session/${h.sessionId}`} className="row-link -mx-2 flex min-h-12 items-center justify-between gap-3 rounded-panel px-2 py-2">
                  <span>{h.date}</span>
                  <span className="text-[14px] text-fg-muted">
                    {t("exercise.setsBest", { sets: h.workingSets })}
                    {h.bestWeightKg !== null ? ` · ${t("exercise.best", { weight: h.bestWeightKg })}` : ""}
                    {h.bestReps !== null ? ` × ${h.bestReps}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <CardHint className="mt-1">{t("exercise.noSessions")}</CardHint>
        )}
      </Card>

      <Card>
        <CardTitle>{t("exercise.settings")}</CardTitle>
        <CardText className="mt-1">{t("exercise.settingsHint")}</CardText>
        <form action={updateExerciseSettingsAction} className="mt-4 flex flex-col gap-4">
          <input type="hidden" name="id" value={ex.id} />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("exercise.increment")} htmlFor="incrementKg">
              <Input id="incrementKg" name="incrementKg" type="number" step="0.5" min={0} max={50} defaultValue={Number(ex.incrementKg)} inputMode="decimal" />
            </Field>
            <Field label={t("exercise.rest")} htmlFor="restSeconds">
              <Input id="restSeconds" name="restSeconds" type="number" step={15} min={0} max={600} defaultValue={ex.restSeconds} inputMode="numeric" />
            </Field>
          </div>
          <Field label={t("exercise.note")} htmlFor="note">
            <Input id="note" name="note" defaultValue={ex.note ?? ""} maxLength={300} placeholder={t("exercise.notePlaceholder")} />
          </Field>
          <Button type="submit" variant="secondary" full>
            {t("common.save")}
          </Button>
        </form>
      </Card>
      <p className="px-1 text-[13px] text-fg-muted">{t("exercise.credit")}</p>
    </Screen>
  );
}
