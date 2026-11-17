"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { getUserSession } from "@/lib/auth/server";
import { getDb } from "@/lib/db/client";
import { profile } from "@/lib/db/schema";

import { isLocale, LOCALE_COOKIE } from "./locales";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Stores the chosen language in the cookie and, when signed in, on the profile. */
export async function setLocaleAction(value: string): Promise<void> {
  if (!isLocale(value)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, value, { path: "/", maxAge: ONE_YEAR, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  const session = await getUserSession();
  if (session) {
    await getDb()
      .insert(profile)
      .values({ userId: session.userId, locale: value })
      .onConflictDoUpdate({ target: profile.userId, set: { locale: value, updatedAt: new Date() } });
  }
}

/**
 * After sign-in: the language chosen on this device (cookie) becomes the
 * profile's language; without a cookie, the profile's language is applied.
 */
export async function syncLocaleAction(): Promise<void> {
  const session = await getUserSession();
  if (!session) return;
  const store = await cookies();
  const fromCookie = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) {
    await getDb()
      .insert(profile)
      .values({ userId: session.userId, locale: fromCookie })
      .onConflictDoUpdate({ target: profile.userId, set: { locale: fromCookie, updatedAt: new Date() } });
    return;
  }
  const rows = await getDb().select({ locale: profile.locale }).from(profile).where(eq(profile.userId, session.userId)).limit(1);
  const saved = rows[0]?.locale;
  if (isLocale(saved)) {
    store.set(LOCALE_COOKIE, saved, { path: "/", maxAge: ONE_YEAR, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  }
}
