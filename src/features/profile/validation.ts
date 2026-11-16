import * as z from "zod";

import { isLocalDate } from "@/lib/dates/local-date";

export const RATE_GOALS = ["gentle_loss", "recomposition", "maintain", "lean_gain"] as const;

const optionalNumber = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.coerce.number().min(min).max(max).optional(),
  );

export const profileInputSchema = z.object({
  intent: z.enum(["onboarding", "settings"]).default("settings"),
  displayName: z.string().trim().max(60).optional().or(z.literal("")),
  heightCm: z.coerce.number().min(100, "Height must be at least 100 cm").max(250),
  birthDate: z
    .string()
    .refine(isLocalDate, "Enter a valid date")
    .refine((d) => d < new Date().toISOString().slice(0, 10), "Birth date must be in the past"),
  sexForFormula: z.enum(["female", "male"]),
  activityLevel: z.enum(["sedentary", "light", "moderate", "active"]),
  rateGoal: z.enum(RATE_GOALS),
  weightKg: optionalNumber(30, 300),
});

export type ProfileInput = z.infer<typeof profileInputSchema>;

export const goalInputSchema = z.object({
  intent: z.enum(["onboarding", "settings"]).default("settings"),
  kcal: z.coerce.number().int().min(800, "Too low to be safe").max(8000),
  proteinG: z.coerce.number().min(0).max(500),
  carbsG: z.coerce.number().min(0).max(1500),
  fatG: z.coerce.number().min(0).max(500),
  method: z.enum(["manual", "mifflin_st_jeor"]).default("manual"),
  estimateInputs: z.string().optional(),
  note: z.string().trim().max(200).optional().or(z.literal("")),
});

export type GoalInput = z.infer<typeof goalInputSchema>;

export function firstIssueMap(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
