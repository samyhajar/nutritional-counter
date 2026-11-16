import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/screen";
import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { startWorkoutAction, updatePlannedWorkoutAction } from "@/features/training/server/actions";
import { getPlannedById } from "@/features/training/server/queries";
import { requireOwnerPage } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Planned workout" };

export default async function PlannedWorkoutPage({ params }: PageProps<"/train/planned/[id]">) {
  const { id } = await params;
  const session = await requireOwnerPage();
  const planned = await getPlannedById(session.userId, id);
  if (!planned) notFound();

  return (
    <Screen title={planned.template.name} subtitle={`${planned.plannedDate}${planned.plannedTime ? ` · ${planned.plannedTime.slice(0, 5)}` : ""}`}>
      <Card>
        <CardTitle>Status: {planned.status}</CardTitle>
        <CardHint className="mt-1">
          {planned.status === "moved" ? `Originally ${planned.originalDate}. ` : ""}
          Moving keeps the session and its place in the plan; it is never counted as missed.
        </CardHint>
        {planned.session ? (
          <Link href={`/train/session/${planned.session.id}`} className="mt-2 block text-[14px] text-accent underline">
            Open the logged session
          </Link>
        ) : (
          <form action={startWorkoutAction} className="mt-3">
            <input type="hidden" name="plannedWorkoutId" value={planned.id} />
            <Button type="submit" size="lg" full>
              Start now
            </Button>
          </form>
        )}
      </Card>

      {planned.status !== "completed" ? (
        <>
          <Card>
            <CardTitle>Move to another day or time</CardTitle>
            <form action={updatePlannedWorkoutAction} className="mt-3 flex flex-col gap-3">
              <input type="hidden" name="plannedWorkoutId" value={planned.id} />
              <input type="hidden" name="action" value="move" />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date" htmlFor="date">
                  <Input id="date" name="date" type="date" defaultValue={planned.plannedDate} required />
                </Field>
                <Field label="Time" htmlFor="time">
                  <Input id="time" name="time" type="time" defaultValue={planned.plannedTime?.slice(0, 5) ?? ""} />
                </Field>
              </div>
              <Field label="Reason (optional)" htmlFor="reason">
                <Input id="reason" name="reason" placeholder="Appointment at 10:30" maxLength={200} />
              </Field>
              <Button type="submit" variant="secondary" full>
                Move workout
              </Button>
            </form>
          </Card>

          <Card>
            <CardTitle>Short on time?</CardTitle>
            <CardHint className="mt-1">The short version keeps only the main lifts (about 30–45 minutes).</CardHint>
            <form action={updatePlannedWorkoutAction} className="mt-3 flex gap-2">
              <input type="hidden" name="plannedWorkoutId" value={planned.id} />
              <input type="hidden" name="action" value="variant" />
              <input type="hidden" name="variant" value={planned.variant === "short" ? "full" : "short"} />
              <Button type="submit" variant="secondary" full>
                {planned.variant === "short" ? "Use the full session" : "Use the short version"}
              </Button>
            </form>
          </Card>

          <Card>
            <form action={updatePlannedWorkoutAction}>
              <input type="hidden" name="plannedWorkoutId" value={planned.id} />
              <input type="hidden" name="action" value={planned.status === "skipped" ? "unskip" : "skip"} />
              <Button type="submit" variant="ghost" full className={planned.status === "skipped" ? "" : "text-danger"}>
                {planned.status === "skipped" ? "Put it back on the plan" : "Skip this session (illness, travel, rest)"}
              </Button>
            </form>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
