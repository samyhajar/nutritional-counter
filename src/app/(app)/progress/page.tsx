import type { Metadata } from "next";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { getLatestWeight } from "@/features/profile/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Progress" };

export default async function ProgressPage() {
  const session = await requireOwnerPage();
  const weight = await getLatestWeight(session.userId);
  return (
    <Screen title="Progress">
      <Card>
        <CardTitle>Body weight</CardTitle>
        <CardHint className="mt-1 tabular">
          {weight ? `Latest: ${Number(weight.weightKg)} kg on ${weight.localDate}` : "No weight logged yet."}
        </CardHint>
      </Card>
      <Card>
        <CardTitle>Trends coming in Phase 4</CardTitle>
        <CardHint className="mt-1">Weight trend, strength per exercise, nutrition adherence and training consistency.</CardHint>
      </Card>
    </Screen>
  );
}
