import { requireOwnerPage } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  await requireOwnerPage();
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-safe pb-safe px-safe">
      <div className="flex flex-1 flex-col gap-6 py-6">{children}</div>
    </div>
  );
}
