import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { GoalsForm } from "@/features/profile/components/goals-form";
import { ageFromBirthDate, estimateGoals, type RateGoal } from "@/features/profile/domain/goal-estimate";
import { getLatestWeight, getProfile } from "@/features/profile/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";
import { todayLocal } from "@/lib/dates/local-date";

export const metadata: Metadata = { title: "Your targets" };

export default async function OnboardingGoalsPage() {
  const session = await requireOwnerPage();
  const [profile, weight] = await Promise.all([getProfile(session.userId), getLatestWeight(session.userId)]);
  if (!profile?.heightCm || !profile.birthDate || !profile.sexForFormula || !profile.activityLevel || !weight?.weightKg) {
    redirect("/onboarding");
  }

  const prefs = (profile.preferences ?? {}) as { rateGoal?: RateGoal };
  const estimate = estimateGoals({
    weightKg: Number(weight.weightKg),
    heightCm: Number(profile.heightCm),
    ageYears: ageFromBirthDate(profile.birthDate, todayLocal(profile.timezone)),
    sex: profile.sexForFormula,
    activity: profile.activityLevel,
    rate: prefs.rateGoal ?? "recomposition",
    proteinPerKg: 130 / Number(weight.weightKg), // owner's stated starting protein goal
  });

  return (
    <>
      <div>
        <p className="text-[13px] font-medium uppercase tracking-wide text-accent">Step 2 of 2</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Daily targets</h1>
        <p className="mt-2 text-[15px] text-fg-muted">
          These are estimates from the Mifflin-St Jeor equation, not measurements. Adjust them after
          two to three weeks based on how your weight actually trends.
        </p>
      </div>

      <Card>
        <CardTitle>How we got here</CardTitle>
        <CardHint className="mt-1 tabular">
          Resting energy ≈ {estimate.bmrKcal} kcal · with activity ≈ {estimate.maintenanceKcal} kcal ·
          pace adjustment {estimate.kcal - estimate.maintenanceKcal >= 0 ? "+" : ""}
          {estimate.kcal - estimate.maintenanceKcal} kcal
        </CardHint>
        <CardHint className="mt-1">
          Protein defaults to 130 g; fat to about 0.8 g per kg; carbohydrates fill the rest.{" "}
          <Link href="/onboarding" className="underline">
            Change inputs
          </Link>
        </CardHint>
      </Card>

      <GoalsForm
        intent="onboarding"
        submitLabel="Save targets and start"
        defaults={{
          kcal: estimate.kcal,
          proteinG: estimate.proteinG,
          carbsG: estimate.carbsG,
          fatG: estimate.fatG,
          method: "mifflin_st_jeor",
          estimateInputs: estimate.inputs,
        }}
      />
    </>
  );
}
