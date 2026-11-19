import type { Metadata } from "next";
import Link from "next/link";

import { Screen } from "@/components/layout/screen";
import { Card, CardText } from "@/components/ui/card";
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
      <Card className="px-2 py-1">
        {sessions.length ? (
          <ul className="flex flex-col divide-y divide-border text-[16px]">
            {sessions.map((s) => (
              <li key={s.id}>
                <Link href={`/train/session/${s.id}`} className="row-link flex min-h-14 items-center justify-between gap-3 rounded-panel px-2 py-3">
                  <span className="font-medium">{s.templateName}</span>
                  <span className="text-[14px] text-fg-muted tabular">
                    {s.localDate}
                    {s.status === "active" ? ` · ${t("common.active")}` : s.endedAt ? ` · ${Math.round((s.endedAt.getTime() - s.startedAt.getTime()) / 60000)} ${t("unit.min")}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <CardText className="px-2 py-3">{t("history.none")}</CardText>
        )}
      </Card>
      <p className="px-1">
        <Link href="/train/log-past" className="link">
          {t("train.logPast")}
        </Link>
      </p>
    </Screen>
  );
}
