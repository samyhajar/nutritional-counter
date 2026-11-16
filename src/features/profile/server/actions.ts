"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireOwner } from "@/lib/auth/server";
import { todayLocal } from "@/lib/dates/local-date";
import { getDb } from "@/lib/db/client";
import { bodyMeasurement, goalVersion, profile } from "@/lib/db/schema";

import { firstIssueMap, goalInputSchema, profileInputSchema } from "../validation";

export interface ActionState {
  ok: boolean;
  errors?: Record<string, string>;
  message?: string;
}

export const initialActionState: ActionState = { ok: false };

export async function saveProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireOwner();
  const parsed = profileInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, errors: firstIssueMap(parsed.error) };
  const input = parsed.data;

  const db = getDb();
  const existing = await db.select({ preferences: profile.preferences, timezone: profile.timezone }).from(profile).where(eq(profile.userId, session.userId)).limit(1);
  const previousPrefs = (existing[0]?.preferences ?? {}) as Record<string, unknown>;
  const timezone = existing[0]?.timezone ?? "Europe/Vienna";
  const today = todayLocal(timezone);

  const values = {
    displayName: input.displayName || null,
    heightCm: input.heightCm.toFixed(1),
    birthDate: input.birthDate,
    sexForFormula: input.sexForFormula,
    activityLevel: input.activityLevel,
    preferences: { ...previousPrefs, rateGoal: input.rateGoal },
    updatedAt: new Date(),
  };

  const statements = [
    db
      .insert(profile)
      .values({ userId: session.userId, ...values })
      .onConflictDoUpdate({ target: profile.userId, set: values }),
  ] as const;

  if (input.weightKg !== undefined) {
    await db.batch([
      statements[0],
      db.insert(bodyMeasurement).values({
        userId: session.userId,
        localDate: today,
        weightKg: input.weightKg.toFixed(2),
        note: input.intent === "onboarding" ? "Starting weight" : null,
      }),
    ]);
  } else {
    await statements[0];
  }

  if (input.intent === "onboarding") redirect("/onboarding/goals");
  revalidatePath("/settings");
  revalidatePath("/today");
  return { ok: true, message: "Profile saved." };
}

export async function saveGoalsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireOwner();
  const parsed = goalInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, errors: firstIssueMap(parsed.error) };
  const input = parsed.data;

  let estimateInputs: unknown = null;
  if (input.estimateInputs) {
    try {
      estimateInputs = JSON.parse(input.estimateInputs);
    } catch {
      estimateInputs = null;
    }
  }

  const db = getDb();
  const prof = await db.select({ timezone: profile.timezone }).from(profile).where(eq(profile.userId, session.userId)).limit(1);
  if (!prof[0]) return { ok: false, message: "Complete your profile first." };
  const today = todayLocal(prof[0].timezone);

  await db.batch([
    db.insert(goalVersion).values({
      userId: session.userId,
      effectiveFrom: today,
      kcal: input.kcal,
      proteinG: input.proteinG.toFixed(1),
      carbsG: input.carbsG.toFixed(1),
      fatG: input.fatG.toFixed(1),
      method: input.method,
      estimateInputs,
      note: input.note || null,
    }),
    db
      .update(profile)
      .set({ onboardingComplete: true, updatedAt: new Date() })
      .where(eq(profile.userId, session.userId)),
  ]);

  if (input.intent === "onboarding") redirect("/today");
  revalidatePath("/settings");
  revalidatePath("/today");
  return { ok: true, message: "Goals saved. They apply from today; earlier days keep their previous targets." };
}

