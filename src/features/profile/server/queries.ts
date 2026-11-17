import "server-only";

import { cache } from "react";
import { and, desc, eq, lte } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { bodyMeasurement, goalVersion, profile } from "@/lib/db/schema";
import type { LocalDate } from "@/lib/dates/local-date";

/** Deduplicated per request: the app layout and the page both need it. */
export const getProfile = cache(async (userId: string) => {
  const rows = await getDb().select().from(profile).where(eq(profile.userId, userId)).limit(1);
  return rows[0] ?? null;
});

/** The goal version in force on a given local date (latest effective_from <= date). */
export async function getGoalFor(userId: string, date: LocalDate) {
  const rows = await getDb()
    .select()
    .from(goalVersion)
    .where(and(eq(goalVersion.userId, userId), lte(goalVersion.effectiveFrom, date)))
    .orderBy(desc(goalVersion.effectiveFrom), desc(goalVersion.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function listGoalVersions(userId: string, limit = 10) {
  return getDb()
    .select()
    .from(goalVersion)
    .where(eq(goalVersion.userId, userId))
    .orderBy(desc(goalVersion.effectiveFrom), desc(goalVersion.createdAt))
    .limit(limit);
}

export async function getLatestWeight(userId: string) {
  const rows = await getDb()
    .select()
    .from(bodyMeasurement)
    .where(eq(bodyMeasurement.userId, userId))
    .orderBy(desc(bodyMeasurement.localDate), desc(bodyMeasurement.measuredAt))
    .limit(1);
  return rows[0] ?? null;
}
