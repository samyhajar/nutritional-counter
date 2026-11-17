import type { Metadata } from "next";
import Link from "next/link";

import { Screen } from "@/components/layout/screen";
import { Card, CardHint } from "@/components/ui/card";
import { listSessions } from "@/features/training/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("history.title") };
}

export default async function HistoryPage() {
  const session = await requireUserPage();
  const { t } = await getI18n();
  const sessions = await listSessions(session.userId, 100);
  return (
    <Screen title={t("history.title")} subtitle={t("history.finished", { count: sessions.filter((s) => s.status === "finished").length })}>
      <Card>
        {sessions.length ? (
          <ul className="flex flex-col divide-y divide-border text-[14px]">
            {sessions.map((s) => (
              <li key={s.id}>
                <Link href={`/train/session/${s.id}`} className="flex items-center justify-between py-3">
                  <span className="font-medium">{s.templateName}</span>
                  <span className="text-fg-muted tabular">
                    {s.localDate}
                    {s.status === "active" ? ` · ${t("common.active")}` : s.endedAt ? ` · ${Math.round((s.endedAt.getTime() - s.startedAt.getTime()) / 60000)} ${t("unit.min")}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <CardHint>{t("history.none")}</CardHint>
        )}
      </Card>
      <Link href="/train/log-past" className="text-[14px] text-accent">
        {t("train.logPast")}
      </Link>
    </Screen>
  );
}
