import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { ExerciseImage } from "@/features/training/components/exercise-image";
import { addTemplateExerciseAction, updateTemplateExerciseAction } from "@/features/training/server/actions";
import { getTemplateByCode, listExercises } from "@/features/training/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/t";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("plan.title") };
}

export default async function TemplatePage({ params }: PageProps<"/train/plan/[code]">) {
  const { code } = await params;
  const session = await requireUserPage();
  const { t } = await getI18n();
  const [template, exercises] = await Promise.all([getTemplateByCode(session.userId, code), listExercises(session.userId)]);
  if (!template) notFound();

  return (
    <Screen title={template.name} subtitle={template.focus ?? undefined}>
      <CardHint>{t("plan.hint")}</CardHint>
      {template.exercises.map((te, index) => {
        const timed = te.timeMaxSeconds !== null;
        return (
          <Card key={te.id}>
            <div className="flex gap-3">
              <ExerciseImage images={te.exercise.images} alt={te.exercise.name} className="h-20 w-24 shrink-0" sizes="96px" />
              <div className="min-w-0 flex-1">
                <Link href={`/train/exercise/${te.exercise.slug}`} className="font-semibold">
                  {index + 1}. {te.exercise.name}
                </Link>
                {te.exercise.name !== te.exercise.nameEn ? <p className="text-[12px] text-fg-muted">{te.exercise.nameEn}</p> : null}
                <p className="text-[13px] text-fg-muted">{te.exercise.primaryMuscles.map((m) => t(`muscle.${m}` as MessageKey)).join(", ")}</p>
                {te.isMain ? <span className="mt-1 inline-block rounded-full bg-accent-soft px-2 text-[11px] font-medium text-accent">{t("plan.mainLift")}</span> : null}
              </div>
            </div>

            <form action={updateTemplateExerciseAction} className="mt-3 grid grid-cols-[1fr_1fr_1fr_1fr_auto] items-end gap-2">
              <input type="hidden" name="id" value={te.id} />
              <input type="hidden" name="action" value="update" />
              <NumberField name="workingSets" label={t("plan.sets")} defaultValue={te.workingSets} min={1} max={10} />
              <NumberField name="repMin" label={timed ? t("plan.minSec") : t("plan.minReps")} defaultValue={timed ? (te.timeMinSeconds ?? 0) : te.repMin} min={0} max={100} disabled={timed} />
              <NumberField name="repMax" label={timed ? t("plan.maxSec") : t("plan.maxReps")} defaultValue={timed ? (te.timeMaxSeconds ?? 0) : te.repMax} min={0} max={100} disabled={timed} />
              <NumberField name="restSeconds" label={t("plan.restS")} defaultValue={te.restSeconds ?? te.exercise.restSeconds} min={0} max={600} />
              <Button type="submit" size="sm" variant="secondary">
                {t("common.save")}
              </Button>
            </form>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
              <form action={updateTemplateExerciseAction}>
                <input type="hidden" name="id" value={te.id} />
                <input type="hidden" name="action" value="up" />
                <Button type="submit" size="sm" variant="ghost" disabled={index === 0}>
                  {t("plan.up")}
                </Button>
              </form>
              <form action={updateTemplateExerciseAction}>
                <input type="hidden" name="id" value={te.id} />
                <input type="hidden" name="action" value="down" />
                <Button type="submit" size="sm" variant="ghost" disabled={index === template.exercises.length - 1}>
                  {t("plan.down")}
                </Button>
              </form>
              <form action={updateTemplateExerciseAction} className="flex items-center gap-1">
                <input type="hidden" name="id" value={te.id} />
                <input type="hidden" name="action" value="replace" />
                <Select name="exerciseId" aria-label={t("plan.replaceLabel", { name: te.exercise.name })} defaultValue={te.exerciseId} className="min-h-9 text-[13px]">
                  {exercises.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </Select>
                <Button type="submit" size="sm" variant="ghost">
                  {t("plan.replace")}
                </Button>
              </form>
              <form action={updateTemplateExerciseAction}>
                <input type="hidden" name="id" value={te.id} />
                <input type="hidden" name="action" value="remove" />
                <Button type="submit" size="sm" variant="ghost" className="text-danger">
                  {t("plan.remove")}
                </Button>
              </form>
            </div>
          </Card>
        );
      })}

      <Card>
        <CardTitle>{t("plan.addExercise")}</CardTitle>
        <form action={addTemplateExerciseAction} className="mt-2 flex gap-2">
          <input type="hidden" name="templateId" value={template.id} />
          <Select name="exerciseId" aria-label={t("plan.exerciseToAdd")} className="flex-1">
            {exercises.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="secondary">
            {t("common.add")}
          </Button>
        </form>
        <Link href="/train/library" className="mt-3 block text-[13px] text-accent">
          {t("train.library")} →
        </Link>
      </Card>
    </Screen>
  );
}

function NumberField({ name, label, defaultValue, min, max, disabled }: { name: string; label: string; defaultValue: number; min: number; max: number; disabled?: boolean }) {
  return (
    <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wide text-fg-muted">
      {label}
      <input type="number" name={name} defaultValue={defaultValue} min={min} max={max} disabled={disabled} inputMode="numeric" className="min-h-10 w-full rounded-md border border-border bg-surface-raised px-1 text-center text-base text-fg tabular disabled:opacity-50" />
    </label>
  );
}
