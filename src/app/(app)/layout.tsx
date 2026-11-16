import { redirect } from "next/navigation";

import { TabBar } from "@/components/layout/tab-bar";
import { getProfile } from "@/features/profile/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";

// Every screen in this group is owner-scoped and rendered per request.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const session = await requireOwnerPage();
  const profile = await getProfile(session.userId);
  if (!profile?.onboardingComplete) redirect("/onboarding");

  return (
    <>
      {children}
      <TabBar />
    </>
  );
}
