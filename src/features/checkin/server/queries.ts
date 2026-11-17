import "server-only";

import { and, asc, eq, gte, lte } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { dailyCheckin, type DailyCheckin } from "@/lib/db/schema";
import type { LocalDate } from "@/lib/dates/local-date";

import type { CheckinLike } from "../domain/recovery";

export function toCheckinLike(row: DailyCheckin): CheckinLike {
  return { energy: row.energy, soreness: row.soreness, sleepQuality: row.sleepQuality, sleepHours: row.sleepHours === null ? null : Number(row.sleepHours) };
}

export async function getCheckin(userId: string, date: LocalDate): Promise<DailyCheckin | null> {
  const rows = await getDb()
    .select()
    .from(dailyCheckin)
    .where(and(eq(dailyCheckin.userId, userId), eq(dailyCheckin.localDate, date)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listCheckins(userId: string, from: LocalDate, to: LocalDate): Promise<DailyCheckin[]> {
  return getDb()
    .select()
    .from(dailyCheckin)
    .where(and(eq(dailyCheckin.userId, userId), gte(dailyCheckin.localDate, from), lte(dailyCheckin.localDate, to)))
    .orderBy(asc(dailyCheckin.localDate));
}
