import type { Metadata } from "next";

import { ProfileForm } from "@/features/profile/components/profile-form";
import { getLatestWeight, getProfile } from "@/features/profile/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("onboarding.title") };
}

export default async function OnboardingPage() {
  const session = await requireUserPage();
  const { t } = await getI18n();
  const [profile, weight] = await Promise.all([getProfile(session.userId), getLatestWeight(session.userId)]);
  const prefs = (profile?.preferences ?? {}) as { rateGoal?: string };

  return (
    <>
      <div>
        <p className="text-[13px] font-medium uppercase tracking-wide text-accent">{t("onboarding.step1")}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{t("onboarding.title")}</h1>
        <p className="mt-2 text-[15px] text-fg-muted">{t("onboarding.intro")}</p>
      </div>
      <ProfileForm
        intent="onboarding"
        submitLabel={t("onboarding.continue")}
        defaults={{
          displayName: profile?.displayName ?? session.name,
          heightCm: profile?.heightCm ?? "177",
          birthDate: profile?.birthDate ?? "",
          sexForFormula: profile?.sexForFormula ?? "male",
          activityLevel: profile?.activityLevel ?? "moderate",
          rateGoal: prefs.rateGoal ?? "recomposition",
          weightKg: weight?.weightKg ?? "70",
        }}
      />
    </>
  );
}
