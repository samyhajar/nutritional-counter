import type { Metadata } from "next";

import { ProfileForm } from "@/features/profile/components/profile-form";
import { getLatestWeight, getProfile } from "@/features/profile/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const session = await requireOwnerPage();
  const [profile, weight] = await Promise.all([getProfile(session.userId), getLatestWeight(session.userId)]);
  const prefs = (profile?.preferences ?? {}) as { rateGoal?: string };

  return (
    <>
      <div>
        <p className="text-[13px] font-medium uppercase tracking-wide text-accent">Step 1 of 2</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Let&apos;s set you up</h1>
        <p className="mt-2 text-[15px] text-fg-muted">
          A few numbers so the app can estimate daily targets. Everything stays editable, and
          nothing here is medical advice.
        </p>
      </div>
      <ProfileForm
        intent="onboarding"
        submitLabel="Continue to targets"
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
