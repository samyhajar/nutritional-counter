/**
 * Seed definition of the four-day upper/lower program and its exercise library.
 * Exercise text and images come from free-exercise-db (public domain); German
 * aliases and coaching cues are written for this app. Everything here is
 * editable in the app after seeding; this file only provides the defaults.
 */

export type Equipment = "machine" | "cable" | "dumbbell" | "barbell" | "kettlebell" | "bodyweight";

export interface ExerciseSeed {
  slug: string;
  /** free-exercise-db id (folder name under exercises/). */
  sourceId: string;
  name: string;
  nameDe: string;
  equipment: Equipment;
  pattern: string;
  /** Smallest sensible load step for this movement in kg. Editable later. */
  incrementKg: number;
  restSeconds: number;
  cues: string[];
  mistakes: string[];
  /** Slugs of acceptable substitutions when a machine is busy or missing. */
  substitutions: string[];
  /** Overrides free-exercise-db names when the gym term is more familiar. */
  note?: string;
}

export const EXERCISES: ExerciseSeed[] = [
  // ---- Upper A ----
  {
    slug: "machine-chest-press",
    sourceId: "Leverage_Chest_Press",
    name: "Machine chest press",
    nameDe: "Brustpresse (Maschine)",
    equipment: "machine",
    pattern: "horizontal push",
    incrementKg: 2.5,
    restSeconds: 90,
    cues: ["Seat so handles sit at mid-chest.", "Shoulder blades back and down against the pad.", "Press smoothly; stop just short of locking the elbows.", "Lower under control for two seconds."],
    mistakes: ["Shrugging the shoulders toward the ears.", "Bouncing out of the bottom position."],
    substitutions: ["incline-dumbbell-press", "cable-chest-press"],
  },
  {
    slug: "lat-pulldown",
    sourceId: "Wide-Grip_Lat_Pulldown",
    name: "Lat pulldown",
    nameDe: "Latzug",
    equipment: "cable",
    pattern: "vertical pull",
    incrementKg: 2.5,
    restSeconds: 90,
    cues: ["Grip slightly wider than shoulders, thighs locked under the pad.", "Lead with the elbows down toward the back pockets.", "Bar to upper chest, chest tall, slight lean back only.", "Let the arms fully extend at the top each rep."],
    mistakes: ["Rocking the torso to create momentum.", "Pulling the bar behind the neck."],
    substitutions: ["seated-cable-row", "chest-supported-row"],
  },
  {
    slug: "seated-shoulder-press",
    sourceId: "Leverage_Shoulder_Press",
    name: "Seated shoulder press",
    nameDe: "Schulterpresse sitzend",
    equipment: "machine",
    pattern: "vertical push",
    incrementKg: 2.5,
    restSeconds: 90,
    cues: ["Handles start around ear height.", "Ribs down, lower back lightly on the pad.", "Press up and slightly in; do not slam the top.", "Dumbbells are a fine alternative."],
    mistakes: ["Arching the lower back hard.", "Flaring elbows straight out to the sides."],
    substitutions: ["dumbbell-shoulder-press", "dumbbell-lateral-raise"],
  },
  {
    slug: "seated-cable-row",
    sourceId: "Seated_Cable_Rows",
    name: "Seated cable row",
    nameDe: "Kabelrudern sitzend",
    equipment: "cable",
    pattern: "horizontal pull",
    incrementKg: 2.5,
    restSeconds: 90,
    cues: ["Neutral spine, knees softly bent.", "Pull the handle to the lower ribs, elbows close to the body.", "Squeeze the shoulder blades together for a moment.", "Reach forward with the shoulder blades on the way out."],
    mistakes: ["Leaning back to finish the rep.", "Rounding the lower back at the stretch."],
    substitutions: ["chest-supported-row", "lat-pulldown"],
  },
  {
    slug: "dumbbell-biceps-curl",
    sourceId: "Dumbbell_Bicep_Curl",
    name: "Dumbbell biceps curl",
    nameDe: "Bizepscurl mit Kurzhanteln",
    equipment: "dumbbell",
    pattern: "elbow flexion",
    incrementKg: 1,
    restSeconds: 60,
    cues: ["Elbows pinned beside the ribs.", "Curl without swinging; lower slowly.", "Palms up at the top, full extension at the bottom.", "Try about 8 kg only if the reps stay strict."],
    mistakes: ["Swinging the torso.", "Half reps at the bottom."],
    substitutions: ["hammer-curl", "machine-biceps-curl"],
  },
  {
    slug: "cable-triceps-pushdown",
    sourceId: "Triceps_Pushdown_-_Rope_Attachment",
    name: "Cable triceps pushdown",
    nameDe: "Trizepsdrücken am Kabel",
    equipment: "cable",
    pattern: "elbow extension",
    incrementKg: 2.5,
    restSeconds: 60,
    cues: ["Elbows tucked and still.", "Push down to full extension, split the rope at the bottom.", "Let the forearms come up to about 90° before the next rep."],
    mistakes: ["Elbows drifting forward.", "Using body weight to push the cable."],
    substitutions: ["overhead-cable-triceps-extension"],
  },
  // ---- Lower A ----
  {
    slug: "leg-press",
    sourceId: "Leg_Press",
    name: "Leg press",
    nameDe: "Beinpresse",
    equipment: "machine",
    pattern: "squat",
    incrementKg: 5,
    restSeconds: 120,
    cues: ["Feet shoulder width, mid-platform.", "Lower until the knees are around 90° without the hips lifting off.", "Push through the whole foot; do not lock the knees hard."],
    mistakes: ["Lower back rounding off the pad at the bottom.", "Knees caving inward."],
    substitutions: ["goblet-squat"],
  },
  {
    slug: "seated-leg-curl",
    sourceId: "Seated_Leg_Curl",
    name: "Seated leg curl",
    nameDe: "Beinbeuger sitzend",
    equipment: "machine",
    pattern: "knee flexion",
    incrementKg: 2.5,
    restSeconds: 90,
    cues: ["Pad just above the heels, thigh pad snug.", "Curl all the way down, pause briefly.", "Return slowly to a full stretch."],
    mistakes: ["Lifting the hips to cheat the weight down.", "Dropping the weight back up."],
    substitutions: ["dumbbell-romanian-deadlift"],
  },
  {
    slug: "leg-extension",
    sourceId: "Leg_Extensions",
    name: "Leg extension",
    nameDe: "Beinstrecker",
    equipment: "machine",
    pattern: "knee extension",
    incrementKg: 2.5,
    restSeconds: 60,
    cues: ["Knee joint lined up with the machine pivot.", "Extend fully and squeeze for a moment.", "Lower under control."],
    mistakes: ["Kicking the weight up with momentum."],
    substitutions: ["leg-press"],
  },
  {
    slug: "standing-calf-raise",
    sourceId: "Standing_Calf_Raises",
    name: "Standing calf raise",
    nameDe: "Wadenheben stehend",
    equipment: "machine",
    pattern: "plantar flexion",
    incrementKg: 5,
    restSeconds: 60,
    cues: ["Balls of the feet on the edge, heels free.", "Full stretch at the bottom, pause.", "Rise as high as possible; pause at the top."],
    mistakes: ["Bouncing out of the stretch."],
    substitutions: ["seated-calf-raise"],
  },
  {
    slug: "cable-crunch",
    sourceId: "Cable_Crunch",
    name: "Cable crunch",
    nameDe: "Kabel-Crunch",
    equipment: "cable",
    pattern: "trunk flexion",
    incrementKg: 2.5,
    restSeconds: 60,
    cues: ["Kneel, rope held beside the head.", "Curl the ribs toward the hips; the hips stay still.", "Control the way back up."],
    mistakes: ["Pulling with the arms.", "Bending at the hips instead of the spine."],
    substitutions: ["plank"],
  },
  // ---- Upper B ----
  {
    slug: "incline-dumbbell-press",
    sourceId: "Incline_Dumbbell_Press",
    name: "Incline dumbbell press",
    nameDe: "Schrägbankdrücken mit Kurzhanteln",
    equipment: "dumbbell",
    pattern: "incline push",
    incrementKg: 2,
    restSeconds: 90,
    cues: ["Bench at about 30°.", "Dumbbells start at chest level, elbows around 45° from the body.", "Press up and slightly together.", "Lower for two seconds."],
    mistakes: ["Elbows flared to 90°.", "Lifting the hips off the bench."],
    substitutions: ["machine-chest-press", "cable-chest-press"],
  },
  {
    slug: "chest-supported-row",
    sourceId: "Dumbbell_Incline_Row",
    name: "Chest-supported row",
    nameDe: "Brustgestütztes Rudern",
    equipment: "dumbbell",
    pattern: "horizontal pull",
    incrementKg: 2,
    restSeconds: 90,
    cues: ["Chest on an incline bench, arms hanging.", "Row the elbows up and back toward the hips.", "Squeeze the shoulder blades, then lower fully."],
    mistakes: ["Lifting the chest off the bench.", "Shrugging instead of rowing."],
    substitutions: ["seated-cable-row", "lat-pulldown"],
  },
  {
    slug: "dumbbell-lateral-raise",
    sourceId: "Side_Lateral_Raise",
    name: "Dumbbell lateral raise",
    nameDe: "Seitheben mit Kurzhanteln",
    equipment: "dumbbell",
    pattern: "shoulder abduction",
    incrementKg: 1,
    restSeconds: 60,
    cues: ["Slight forward lean, soft elbows.", "Raise to shoulder height, leading with the elbows.", "Lower slowly; keep it light and strict."],
    mistakes: ["Swinging the weights up.", "Shrugging the traps."],
    substitutions: ["seated-shoulder-press"],
  },
  {
    slug: "pec-deck-fly",
    sourceId: "Butterfly",
    name: "Pec deck fly",
    nameDe: "Butterfly",
    equipment: "machine",
    pattern: "horizontal adduction",
    incrementKg: 2.5,
    restSeconds: 60,
    cues: ["Handles at chest height, slight bend in the elbows.", "Bring the arms together in a wide arc.", "Open only as far as comfortable for the shoulders."],
    mistakes: ["Over-stretching at the open position."],
    substitutions: ["machine-chest-press"],
  },
  {
    slug: "hammer-curl",
    sourceId: "Hammer_Curls",
    name: "Hammer curl",
    nameDe: "Hammercurls",
    equipment: "dumbbell",
    pattern: "elbow flexion",
    incrementKg: 1,
    restSeconds: 60,
    cues: ["Neutral grip, thumbs up.", "Curl without swinging; lower slowly."],
    mistakes: ["Swinging the torso."],
    substitutions: ["dumbbell-biceps-curl"],
  },
  {
    slug: "overhead-cable-triceps-extension",
    sourceId: "Cable_Rope_Overhead_Triceps_Extension",
    name: "Overhead cable triceps extension",
    nameDe: "Trizepsdrücken über Kopf am Kabel",
    equipment: "cable",
    pattern: "elbow extension",
    incrementKg: 2.5,
    restSeconds: 60,
    cues: ["Face away from the stack, rope behind the head.", "Extend the arms forward and up; elbows stay near the ears.", "Stretch the triceps on the way back."],
    mistakes: ["Elbows flaring wide.", "Arching the back to push."],
    substitutions: ["cable-triceps-pushdown"],
  },
  // ---- Lower B ----
  {
    slug: "goblet-squat",
    sourceId: "Goblet_Squat",
    name: "Goblet squat",
    nameDe: "Goblet Squat",
    equipment: "dumbbell",
    pattern: "squat",
    incrementKg: 2,
    restSeconds: 120,
    cues: ["Hold one dumbbell (or kettlebell) at the chest.", "Sit down between the heels, chest tall.", "Knees track over the toes; drive up through the whole foot."],
    mistakes: ["Heels lifting.", "Rounding the upper back."],
    substitutions: ["leg-press"],
  },
  {
    slug: "dumbbell-romanian-deadlift",
    sourceId: "Stiff-Legged_Dumbbell_Deadlift",
    name: "Dumbbell Romanian deadlift",
    nameDe: "Rumänisches Kreuzheben mit Kurzhanteln",
    equipment: "dumbbell",
    pattern: "hip hinge",
    incrementKg: 2,
    restSeconds: 120,
    cues: ["Soft knees, dumbbells close to the thighs.", "Push the hips back; the back stays flat.", "Lower until the hamstrings stretch, then stand tall."],
    mistakes: ["Rounding the lower back.", "Turning it into a squat."],
    substitutions: ["seated-leg-curl"],
    note: "Image shows the stiff-legged variant; keep a soft knee bend.",
  },
  {
    slug: "hip-thrust",
    sourceId: "Barbell_Hip_Thrust",
    name: "Hip thrust (machine)",
    nameDe: "Hip Thrust (Maschine)",
    equipment: "machine",
    pattern: "hip extension",
    incrementKg: 5,
    restSeconds: 90,
    cues: ["Upper back on the pad, feet flat.", "Drive the hips up until the torso is level; chin tucked.", "Squeeze the glutes at the top, lower under control."],
    mistakes: ["Hyperextending the lower back at the top."],
    substitutions: ["dumbbell-romanian-deadlift"],
    note: "Image shows the barbell version; the machine works the same way.",
  },
  {
    slug: "seated-calf-raise",
    sourceId: "Seated_Calf_Raise",
    name: "Seated calf raise",
    nameDe: "Wadenheben sitzend",
    equipment: "machine",
    pattern: "plantar flexion",
    incrementKg: 5,
    restSeconds: 60,
    cues: ["Pad across the lower thighs.", "Full stretch at the bottom, pause.", "Rise high and pause at the top."],
    mistakes: ["Bouncing."],
    substitutions: ["standing-calf-raise"],
  },
  {
    slug: "plank",
    sourceId: "Plank",
    name: "Plank",
    nameDe: "Unterarmstütz (Plank)",
    equipment: "bodyweight",
    pattern: "anti-extension",
    incrementKg: 0,
    restSeconds: 60,
    cues: ["Forearms down, elbows under the shoulders.", "Squeeze glutes, ribs down, one straight line.", "Breathe normally; stop when the hips sag."],
    mistakes: ["Hips sagging or piking up."],
    substitutions: ["cable-crunch"],
  },
  // ---- Substitution-only extras ----
  {
    slug: "cable-chest-press",
    sourceId: "Cable_Chest_Press",
    name: "Cable chest press",
    nameDe: "Brustpresse am Kabel",
    equipment: "cable",
    pattern: "horizontal push",
    incrementKg: 2.5,
    restSeconds: 90,
    cues: ["Stand in a split stance, handles at chest height.", "Press forward and together; control the return."],
    mistakes: ["Leaning too far forward."],
    substitutions: ["machine-chest-press"],
  },
  {
    slug: "dumbbell-shoulder-press",
    sourceId: "Dumbbell_Shoulder_Press",
    name: "Dumbbell shoulder press",
    nameDe: "Schulterdrücken mit Kurzhanteln",
    equipment: "dumbbell",
    pattern: "vertical push",
    incrementKg: 2,
    restSeconds: 90,
    cues: ["Seated with back support, dumbbells at ear height.", "Press up without the elbows flaring fully; ribs down."],
    mistakes: ["Arching the lower back."],
    substitutions: ["seated-shoulder-press"],
  },
  {
    slug: "machine-biceps-curl",
    sourceId: "Machine_Bicep_Curl",
    name: "Machine biceps curl",
    nameDe: "Bizepscurl (Maschine)",
    equipment: "machine",
    pattern: "elbow flexion",
    incrementKg: 2.5,
    restSeconds: 60,
    cues: ["Elbows on the pad in line with the pivot.", "Curl fully, lower slowly."],
    mistakes: ["Lifting the elbows off the pad."],
    substitutions: ["dumbbell-biceps-curl"],
  },
];

export interface TemplateExerciseSeed {
  slug: string;
  sets: number;
  repMin: number;
  repMax: number;
  /** For timed holds (plank): seconds instead of reps. */
  timeSeconds?: [number, number];
  main?: boolean;
}

export interface TemplateSeed {
  code: "lower_a" | "upper_a" | "lower_b" | "upper_b";
  name: string;
  focus: string;
  exercises: TemplateExerciseSeed[];
}

export const TEMPLATES: TemplateSeed[] = [
  {
    code: "lower_a",
    name: "Lower A",
    focus: "Quads, hamstrings, calves, abs",
    exercises: [
      { slug: "leg-press", sets: 3, repMin: 10, repMax: 12, main: true },
      { slug: "seated-leg-curl", sets: 3, repMin: 10, repMax: 12, main: true },
      { slug: "leg-extension", sets: 2, repMin: 10, repMax: 15 },
      { slug: "standing-calf-raise", sets: 3, repMin: 12, repMax: 15 },
      { slug: "cable-crunch", sets: 3, repMin: 12, repMax: 15 },
    ],
  },
  {
    code: "upper_a",
    name: "Upper A",
    focus: "Chest, back, shoulders, arms",
    exercises: [
      { slug: "machine-chest-press", sets: 3, repMin: 8, repMax: 12, main: true },
      { slug: "lat-pulldown", sets: 3, repMin: 8, repMax: 12, main: true },
      { slug: "seated-shoulder-press", sets: 2, repMin: 8, repMax: 12 },
      { slug: "seated-cable-row", sets: 2, repMin: 10, repMax: 12 },
      { slug: "dumbbell-biceps-curl", sets: 2, repMin: 10, repMax: 15 },
      { slug: "cable-triceps-pushdown", sets: 2, repMin: 10, repMax: 15 },
    ],
  },
  {
    code: "lower_b",
    name: "Lower B",
    focus: "Legs, glutes, calves, core",
    exercises: [
      { slug: "goblet-squat", sets: 3, repMin: 8, repMax: 12, main: true },
      { slug: "dumbbell-romanian-deadlift", sets: 3, repMin: 8, repMax: 12, main: true },
      { slug: "hip-thrust", sets: 2, repMin: 10, repMax: 12 },
      { slug: "seated-calf-raise", sets: 3, repMin: 12, repMax: 15 },
      { slug: "plank", sets: 3, repMin: 0, repMax: 0, timeSeconds: [30, 45] },
    ],
  },
  {
    code: "upper_b",
    name: "Upper B",
    focus: "Chest, back, shoulders, arms",
    exercises: [
      { slug: "incline-dumbbell-press", sets: 3, repMin: 8, repMax: 12, main: true },
      { slug: "chest-supported-row", sets: 3, repMin: 8, repMax: 12, main: true },
      { slug: "dumbbell-lateral-raise", sets: 3, repMin: 12, repMax: 15 },
      { slug: "pec-deck-fly", sets: 2, repMin: 10, repMax: 15 },
      { slug: "hammer-curl", sets: 2, repMin: 10, repMax: 15 },
      { slug: "overhead-cable-triceps-extension", sets: 2, repMin: 10, repMax: 15 },
    ],
  },
];

/** Owner's week: Monday lower, Tuesday upper, Wednesday rest, Thursday lower, Friday upper. */
export const WEEKLY_RULES: { weekday: number; code: TemplateSeed["code"]; time: string }[] = [
  { weekday: 1, code: "lower_a", time: "09:30" },
  { weekday: 2, code: "upper_a", time: "09:30" },
  { weekday: 4, code: "lower_b", time: "09:30" },
  { weekday: 5, code: "upper_b", time: "09:30" },
];

/** Program start and the first, irregular week. Regular rules apply from the Monday after. */
export const PROGRAM_START = "2026-11-17";
export const FIRST_WEEK: { date: string; code: TemplateSeed["code"] }[] = [
  { date: "2026-11-17", code: "upper_a" },
  { date: "2026-11-19", code: "lower_a" },
  { date: "2026-11-20", code: "upper_b" },
  { date: "2026-11-21", code: "lower_b" },
];
export const REGULAR_RULES_FROM = "2026-11-23";
/** Two working sets per exercise during the first two weeks back in the gym. */
export const INTRO_VOLUME_UNTIL = "2026-11-30";
export const INTRO_WORKING_SETS = 2;
