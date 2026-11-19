import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { WorkoutSessionView } from "@/features/training/components/workout-session-view";
import { getSessionDetail, listExercises } from "@/features/training/server/queries";
import { requireUserPage } from "@/lib/auth/server";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("session.title") };
}

export default async function SessionPage({ params }: PageProps<"/train/session/[id]">) {
  const { id } = await params;
  const session = await requireUserPage();
  const { t } = await getI18n();
  const [detail, exercises] = await Promise.all([getSessionDetail(session.userId, id), listExercises(session.userId)]);
  if (!detail) notFound();

  return (
    <Screen title={detail.templateName} subtitle={detail.variant === "short" ? t("session.shortVersion") : detail.status === "active" ? t("session.inProgress") : detail.localDate}>
      <WorkoutSessionView session={detail} exerciseOptions={exercises.map((e) => ({ id: e.id, slug: e.slug, name: e.name, primaryMuscles: e.primaryMuscles }))} />
    </Screen>
  );
}
