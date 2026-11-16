import type { Metadata } from "next";
import Link from "next/link";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint } from "@/components/ui/card";
import { listSessions } from "@/features/training/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";

export const metadata: Metadata = { title: "History" };

export default async function HistoryPage() {
  const session = await requireOwnerPage();
  const sessions = await listSessions(session.userId, 100);
  return (
    <Screen title="History" subtitle={`${sessions.filter((s) => s.status === "finished").length} finished sessions`}>
      <Card>
        {sessions.length ? (
          <ul className="flex flex-col divide-y divide-border text-[14px]">
            {sessions.map((s) => (
              <li key={s.id}>
                <Link href={`/train/session/${s.id}`} className="flex items-center justify-between py-3">
                  <span className="font-medium">{s.templateName}</span>
                  <span className="text-fg-muted tabular">
                    {s.localDate}
                    {s.status === "active" ? " · active" : s.endedAt ? ` · ${Math.round((s.endedAt.getTime() - s.startedAt.getTime()) / 60000)} min` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <CardHint>No sessions yet.</CardHint>
        )}
      </Card>
      <Link href="/train/log-past" className="text-[14px] text-accent">
        Log a past session
      </Link>
    </Screen>
  );
}
