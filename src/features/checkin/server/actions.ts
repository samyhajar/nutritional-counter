"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";

import { requireUser } from "@/lib/auth/server";
import { isLocalDate, todayLocal } from "@/lib/dates/local-date";
import { getDb } from "@/lib/db/client";
import { dailyCheckin, profile } from "@/lib/db/schema";

const scale = z.coerce.number().int().min(1).max(5);

const checkinSchema = z.object({
  date: z.string().optional(),
  energy: scale,
  soreness: scale,
  sleepQuality: scale,
  sleepHours: z.preprocess((v) => (v === "" || v === undefined ? null : v), z.coerce.number().min(0).max(24).nullable()),
  note: z.string().trim().max(300).optional(),
  back: z.string().optional(),
});

/** Upserts today's check-in (one row per user and day). */
export async function saveCheckinAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const parsed = checkinSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/today?error=checkin");
  const input = parsed.data;
  const db = getDb();
  const rows = await db.select({ timezone: profile.timezone }).from(profile).where(eq(profile.userId, session.userId)).limit(1);
  const today = todayLocal(rows[0]?.timezone ?? "Europe/Vienna");
  const date = input.date && isLocalDate(input.date) && input.date <= today ? input.date : today;
  const values = {
    energy: input.energy,
    soreness: input.soreness,
    sleepQuality: input.sleepQuality,
    sleepHours: input.sleepHours === null ? null : input.sleepHours.toFixed(1),
    note: input.note || null,
    updatedAt: new Date(),
  };
  await db
    .insert(dailyCheckin)
    .values({ userId: session.userId, localDate: date, ...values })
    .onConflictDoUpdate({ target: [dailyCheckin.userId, dailyCheckin.localDate], set: values });
  revalidatePath("/today");
  revalidatePath("/progress");
  revalidatePath("/train", "layout");
  redirect(input.back && input.back.startsWith("/") ? (input.back as "/today") : "/today");
}
