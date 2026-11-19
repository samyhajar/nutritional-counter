import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Card, CardHint, CardText, CardTitle } from "@/components/ui/card";
import { GoalsForm } from "@/features/profile/components/goals-form";
import { ageFromBirthDate, estimateGoals, type RateGoal } from "@/features/profile/domain/goal-estimate";
import { getLatestWeight, getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { todayLocal } from "@/lib/dates/local-date";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("onboarding.goalsTitle") };
}

export default async function OnboardingGoalsPage() {
  const session = await requireUserPage();
  const { t } = await getI18n();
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
    proteinPerKg: 130 / Number(weight.weightKg), // starting protein goal
  });
  const adjustment = estimate.kcal - estimate.maintenanceKcal;

  return (
    <>
      <div>
        <p className="t-label">{t("onboarding.step2")}</p>
        <h1 className="mt-2 text-[28px] leading-tight">{t("onboarding.goalsTitle")}</h1>
        <p className="mt-2 text-[16px]">{t("onboarding.goalsIntro")}</p>
      </div>

      <Card>
        <CardTitle>{t("onboarding.howTitle")}</CardTitle>
        <CardHint className="mt-2 tabular">
          {t("onboarding.howLine", { bmr: estimate.bmrKcal, maintenance: estimate.maintenanceKcal, adjustment: `${adjustment >= 0 ? "+" : ""}${adjustment}` })}
        </CardHint>
        <CardText className="mt-2">
          {t("onboarding.howProtein")}{" "}
          <Link href="/onboarding" className="link">
            {t("onboarding.changeInputs")}
          </Link>
        </CardText>
      </Card>

      <GoalsForm
        intent="onboarding"
        submitLabel={t("onboarding.saveAndStart")}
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
