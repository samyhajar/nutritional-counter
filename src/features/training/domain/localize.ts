import type { Locale } from "@/lib/i18n/locales";
import type { Exercise } from "@/lib/db/schema";

export interface ExerciseTranslation {
  name: string;
  cues: string[];
  mistakes: string[];
}

/** Shape of the exercise.i18n column. */
export type ExerciseI18nColumn = Partial<Record<"de" | "ar", ExerciseTranslation>>;

/** The exercise as the user should read it: localized name, cues and mistakes; English kept as `nameEn`. */
export type LocalizedExercise = Exercise & { nameEn: string };

/**
 * Overlays the stored translation for `locale` on top of the English row.
 * Missing translations fall back to English field by field, so a half
 * translated exercise never shows an empty list.
 */
export function localizeExercise(ex: Exercise, locale: Locale): LocalizedExercise {
  const nameEn = ex.name;
  if (locale === "en") return { ...ex, nameEn };
  const tr = (ex.i18n as ExerciseI18nColumn | null)?.[locale];
  return {
    ...ex,
    nameEn,
    name: tr?.name || (locale === "de" ? ex.nameDe : null) || ex.name,
    cues: tr?.cues?.length ? tr.cues : ex.cues,
    mistakes: tr?.mistakes?.length ? tr.mistakes : ex.mistakes,
  };
}

export const MUSCLE_GROUPS = ["chest", "back", "shoulders", "arms", "legs", "core"] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

const GROUP_OF: Record<string, MuscleGroup> = {
  chest: "chest",
  lats: "back",
  "middle back": "back",
  "lower back": "back",
  traps: "back",
  neck: "back",
  shoulders: "shoulders",
  biceps: "arms",
  triceps: "arms",
  forearms: "arms",
  quadriceps: "legs",
  hamstrings: "legs",
  glutes: "legs",
  calves: "legs",
  abductors: "legs",
  adductors: "legs",
  abdominals: "core",
};

/** Which library section an exercise belongs to, from its first primary muscle. */
export function muscleGroupOf(ex: Pick<Exercise, "primaryMuscles">): MuscleGroup {
  const first = ex.primaryMuscles[0];
  return (first ? GROUP_OF[first] : undefined) ?? "core";
}

export function groupExercises<T extends Pick<Exercise, "primaryMuscles">>(exercises: T[]): Record<MuscleGroup, T[]> {
  const out = Object.fromEntries(MUSCLE_GROUPS.map((g) => [g, [] as T[]])) as Record<MuscleGroup, T[]>;
  for (const ex of exercises) out[muscleGroupOf(ex)].push(ex);
  return out;
}
