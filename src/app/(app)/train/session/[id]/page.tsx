import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { WorkoutSessionView } from "@/features/training/components/workout-session-view";
import { getSessionDetail, listExercises } from "@/features/training/server/queries";
import { requireUserPage } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Workout" };

export default async function SessionPage({ params }: PageProps<"/train/session/[id]">) {
  const { id } = await params;
  const session = await requireUserPage();
  const [detail, exercises] = await Promise.all([getSessionDetail(session.userId, id), listExercises(session.userId)]);
  if (!detail) notFound();

  return (
    <Screen title={detail.templateName} subtitle={detail.variant === "short" ? "Short version" : detail.status === "active" ? "In progress" : detail.localDate}>
      <WorkoutSessionView session={detail} exerciseOptions={exercises.map((e) => ({ id: e.id, slug: e.slug, name: e.name }))} />
    </Screen>
  );
}
