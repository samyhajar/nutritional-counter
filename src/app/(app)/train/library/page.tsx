import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardText, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";
import { ExerciseImage } from "@/features/training/components/exercise-image";
import { EQUIPMENT_FILTERS, isCurated, isEquipmentFilter, matchesEquipment, matchesQuery, type EquipmentFilter } from "@/features/training/domain/catalog";
import { groupExercises, MUSCLE_GROUPS, muscleGroupOf, type LocalizedExercise, type MuscleGroup } from "@/features/training/domain/localize";
import { addTemplateExerciseAction } from "@/features/training/server/actions";
import { listExercises, listTemplates } from "@/features/training/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n, type I18n } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/t";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("library.title") };
}

const PAGE = 40;
const MAX_PAGE = 400;
const EQUIPMENT_LABEL: Record<EquipmentFilter, MessageKey> = {
  all: "library.all",
  machine: "library.machines",
  cable: "library.cables",
  free: "library.freeWeights",
  body: "library.bodyweight",
  other: "library.bandsOther",
};

type GroupFilter = MuscleGroup | "all";

interface Filters {
  q: string;
  eq: EquipmentFilter;
  g: GroupFilter;
  n: number;
}

function libraryHref(f: Filters) {
  const query: Record<string, string> = {};
  if (f.q) query.q = f.q;
  if (f.eq !== "all") query.eq = f.eq;
  if (f.g !== "all") query.g = f.g;
  if (f.n > PAGE) query.n = String(f.n);
  return { pathname: "/train/library" as const, query };
}

/** The curated program exercises first (they carry cues), then the rest of the catalog by name. */
function byCuratedThenName(a: LocalizedExercise, b: LocalizedExercise) {
  return Number(isCurated(b)) - Number(isCurated(a)) || a.name.localeCompare(b.name);
}

/**
 * "What to train": the shared exercise library. Unfiltered, it shows the curated
 * program exercises by muscle group with a way into the full catalog of each
 * group; a search word or a filter turns it into one paged list.
 */
export default async function LibraryPage({ searchParams }: PageProps<"/train/library">) {
  const session = await requireUserPage();
  const [i18n, sp, exercises, templates] = await Promise.all([getI18n(), searchParams, listExercises(session.userId), listTemplates(session.userId)]);
  const { t } = i18n;
  const filters: Filters = {
    q: typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "",
    eq: isEquipmentFilter(sp.eq) ? sp.eq : "all",
    g: (MUSCLE_GROUPS as readonly string[]).includes(String(sp.g)) ? (String(sp.g) as MuscleGroup) : "all",
    n: Math.min(Math.max(Number(sp.n) || PAGE, PAGE), MAX_PAGE),
  };
  const filtering = Boolean(filters.q) || filters.eq !== "all" || filters.g !== "all";
  const inPlan = new Map<string, string[]>();
  for (const tp of templates) for (const te of tp.exercises) inPlan.set(te.exerciseId, [...(inPlan.get(te.exerciseId) ?? []), tp.name]);

  const matching = exercises
    .filter((ex) => matchesQuery(filters.q, ex.name, ex.nameEn, ex.nameDe) && matchesEquipment(filters.eq, ex.equipment) && (filters.g === "all" || muscleGroupOf(ex) === filters.g))
    .sort(byCuratedThenName);
  const groups = groupExercises(exercises);
  const filteredBack = `/train/library?${new URLSearchParams(libraryHref(filters).query)}`;

  const row = (ex: LocalizedExercise, back: string) => <ExerciseRow key={ex.id} ex={ex} back={back} used={inPlan.get(ex.id)} templates={templates} i18n={i18n} />;

  return (
    <Screen title={t("library.title")} subtitle={t("library.subtitle", { count: exercises.length })}>
      <CardText className="px-1">{t("library.intro")}</CardText>

      <form method="get" action="/train/library" className="flex gap-2">
        {filters.eq !== "all" ? <input type="hidden" name="eq" value={filters.eq} /> : null}
        {filters.g !== "all" ? <input type="hidden" name="g" value={filters.g} /> : null}
        <Input name="q" type="search" defaultValue={filters.q} placeholder={t("library.searchPlaceholder")} enterKeyHint="search" aria-label={t("library.search")} />
        <Button type="submit" variant="secondary" size="lg" aria-label={t("common.search")} className="size-12 shrink-0 px-0">
          <Search className="size-5" aria-hidden />
        </Button>
      </form>

      <nav aria-label={t("library.equipment")} className="-mx-page flex gap-2 overflow-x-auto px-page [scrollbar-width:none]">
        {EQUIPMENT_FILTERS.map((eq) => (
          <Link key={eq} href={libraryHref({ ...filters, eq, n: PAGE })} aria-current={eq === filters.eq ? "true" : undefined} className="chip shrink-0">
            {t(EQUIPMENT_LABEL[eq])}
          </Link>
        ))}
      </nav>
      <nav aria-label={t("library.muscles")} className="-mx-page flex gap-2 overflow-x-auto px-page [scrollbar-width:none]">
        {(["all", ...MUSCLE_GROUPS] as GroupFilter[]).map((g) => (
          <Link key={g} href={libraryHref({ ...filters, g, n: PAGE })} aria-current={g === filters.g ? "true" : undefined} className="chip shrink-0">
            {g === "all" ? t("library.all") : t(`group.${g}`)}
          </Link>
        ))}
      </nav>

      {filtering ? (
        <Card className="p-0">
          <div className="px-4 pt-4 pb-3">
            <CardTitle>{filters.g === "all" ? t("library.results", { n: matching.length }) : t(`group.${filters.g}`)}</CardTitle>
            <CardHint className="mt-1">{filters.g === "all" ? t(EQUIPMENT_LABEL[filters.eq]) : t("library.results", { n: matching.length })}</CardHint>
          </div>
          {matching.length ? (
            <ul className="divide-y divide-border border-t border-border">{matching.slice(0, filters.n).map((ex) => row(ex, filteredBack))}</ul>
          ) : (
            <CardText className="border-t border-border px-4 py-4">{t("library.noResults")}</CardText>
          )}
          {matching.length > filters.n ? (
            <div className="border-t border-border p-3">
              <Link href={libraryHref({ ...filters, n: filters.n + PAGE })} className="btn btn-secondary w-full">
                {t("library.showMore")}
              </Link>
            </div>
          ) : null}
        </Card>
      ) : (
        MUSCLE_GROUPS.map((g) => {
          const curated = groups[g].filter(isCurated);
          return (
            <Card key={g} id={`group-${g}`} className="scroll-mt-24 p-0">
              <div className="px-4 pt-4 pb-3">
                <CardTitle>{t(`group.${g}`)}</CardTitle>
                <CardHint className="mt-1">{t(`group.${g}.hint` as MessageKey)}</CardHint>
              </div>
              <ul className="divide-y divide-border border-t border-border">{curated.map((ex) => row(ex, `/train/library#group-${g}`))}</ul>
              {groups[g].length > curated.length ? (
                <div className="border-t border-border p-3">
                  <Link href={libraryHref({ ...filters, g })} className="btn btn-secondary w-full">
                    {t("library.allInGroup", {
                      n: groups[g].length,
                      group: t(`group.${g}`),
                    })}
                  </Link>
                </div>
              ) : null}
            </Card>
          );
        })
      )}
      <p className="px-1 text-[13px] text-fg-muted">{t("exercise.credit")}</p>
    </Screen>
  );
}

interface RowProps {
  ex: LocalizedExercise;
  back: string;
  used: string[] | undefined;
  templates: Awaited<ReturnType<typeof listTemplates>>;
  i18n: I18n;
}

function ExerciseRow({ ex, back, used, templates, i18n: { t } }: RowProps) {
  return (
    <li className="flex flex-col gap-3 px-4 py-3">
      <div className="flex gap-3">
        <Link href={`/train/exercise/${ex.slug}`} className="shrink-0">
          <ExerciseImage images={ex.images.slice(0, 1)} alt="" className="h-16 w-20" sizes="80px" />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/train/exercise/${ex.slug}`} className="text-[16px] font-medium leading-tight">
            {ex.name}
          </Link>
          <p className="mt-0.5 text-[13px] text-fg-muted">
            {t(`equipment.${ex.equipment}` as MessageKey)} · {ex.primaryMuscles.map((m) => t(`muscle.${m}` as MessageKey)).join(", ")}
          </p>
          {used ? (
            <p className="text-[13px] font-medium text-fg">
              {used.join(", ")} · {t("library.inPlan")}
            </p>
          ) : null}
        </div>
      </div>
      {templates.length ? (
        <form action={addTemplateExerciseAction} className="flex flex-col gap-2">
          <input type="hidden" name="exerciseId" value={ex.id} />
          <input type="hidden" name="back" value={back} />
          <label htmlFor={`add-${ex.id}`} className="text-[14px] font-medium">
            {t("library.addTo")}
          </label>
          <div className="flex items-center gap-2">
            <Select id={`add-${ex.id}`} name="templateId" defaultValue={templates[0]!.id} className="min-h-11 flex-1 text-[14px]">
              {templates.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {tp.name}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="secondary" className="px-4">
              {t("library.add")}
            </Button>
          </div>
        </form>
      ) : null}
    </li>
  );
}
