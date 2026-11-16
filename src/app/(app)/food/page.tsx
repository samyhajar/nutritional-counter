import type { Metadata } from "next";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Food" };

export default function FoodPage() {
  return (
    <Screen title="Food">
      <Card>
        <CardTitle>Diary coming in Phase 2</CardTitle>
        <CardHint className="mt-1">
          Search real food data, log portions in seconds, save meals and shakes, and see what remains toward your
          targets.
        </CardHint>
      </Card>
    </Screen>
  );
}
