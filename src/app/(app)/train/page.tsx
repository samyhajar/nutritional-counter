import type { Metadata } from "next";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Train" };

export default function TrainPage() {
  return (
    <Screen title="Train">
      <Card>
        <CardTitle>Training plan coming in Phase 3</CardTitle>
        <CardHint className="mt-1">
          Upper A / Lower A / Upper B / Lower B with illustrated exercises, set logging, rest timer and flexible
          rescheduling.
        </CardHint>
      </Card>
    </Screen>
  );
}
