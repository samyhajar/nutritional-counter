import type { Metadata } from "next";
import Link from "next/link";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { ExerciseImage } from "@/features/training/components/exercise-image";
import { groupExercises, MUSCLE_GROUPS } from "@/features/training/domain/localize";
import { addTemplateExerciseAction } from "@/features/training/server/actions";
import { listExercises, listTemplates } from "@/features/training/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/t";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("library.title") };
}

/** "What to train": the shared exercise library by muscle group, with one-tap adding to the user's own workouts. */
export default async function LibraryPage() {
  const session = await requireUserPage();
  const { t } = await getI18n();
  const [exercises, templates] = await Promise.all([listExercises(session.userId), listTemplates(session.userId)]);
  const groups = groupExercises(exercises);
  const inPlan = new Map<string, string[]>();
  for (const tp of templates) for (const te of tp.exercises) inPlan.set(te.exerciseId, [...(inPlan.get(te.exerciseId) ?? []), tp.name]);

  return (
    <Screen title={t("library.title")} subtitle={t("library.subtitle", { count: exercises.length })}>
      <CardHint>{t("library.intro")}</CardHint>
      <nav className="flex flex-wrap gap-2" aria-label={t("library.title")}>
        {MUSCLE_GROUPS.map((g) => (
          <a key={g} href={`#group-${g}`} className="min-h-9 rounded-full border border-border px-3 text-[13px] leading-9 text-fg">
            {t(`group.${g}`)} <span className="text-fg-muted tabular">{groups[g].length}</span>
          </a>
        ))}
      </nav>

      {MUSCLE_GROUPS.map((g) => (
        <Card key={g} id={`group-${g}`} className="scroll-mt-24 p-0">
          <div className="px-4 pt-3 pb-2">
            <CardTitle>{t(`group.${g}`)}</CardTitle>
            <CardHint className="mt-0.5">{t(`group.${g}.hint` as MessageKey)}</CardHint>
          </div>
          <ul className="divide-y divide-border">
            {groups[g].map((ex) => {
              const used = inPlan.get(ex.id);
              return (
                <li key={ex.id} className="flex flex-col gap-2 px-4 py-3">
                  <div className="flex gap-3">
                    <Link href={`/train/exercise/${ex.slug}`} className="shrink-0">
                      <ExerciseImage images={ex.images.slice(0, 1)} alt="" className="h-16 w-20" sizes="80px" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/train/exercise/${ex.slug}`} className="font-semibold leading-tight">
                        {ex.name}
                      </Link>
                      <p className="text-[12px] text-fg-muted">
                        {t(`equipment.${ex.equipment}` as MessageKey)} · {ex.primaryMuscles.map((m) => t(`muscle.${m}` as MessageKey)).join(", ")}
                      </p>
                      {used ? (
                        <p className="text-[12px] text-accent">
                          {used.join(", ")} · {t("library.inPlan")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {templates.length ? (
                    <form action={addTemplateExerciseAction} className="flex items-center gap-2">
                      <input type="hidden" name="exerciseId" value={ex.id} />
                      <input type="hidden" name="back" value={`/train/library#group-${g}`} />
                      <label htmlFor={`add-${ex.id}`} className="text-[12px] text-fg-muted">
                        {t("library.addTo")}
                      </label>
                      <Select id={`add-${ex.id}`} name="templateId" defaultValue={templates[0]!.id} className="min-h-9 flex-1 text-[13px]">
                        {templates.map((tp) => (
                          <option key={tp.id} value={tp.id}>
                            {tp.name}
                          </option>
                        ))}
                      </Select>
                      <Button type="submit" size="sm" variant="secondary">
                        {t("library.add")}
                      </Button>
                    </form>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
      <CardHint>{t("exercise.credit")}</CardHint>
    </Screen>
  );
}
