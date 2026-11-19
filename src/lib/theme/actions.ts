"use server";

import { cookies } from "next/headers";

import { isTheme, THEME_COOKIE } from "./theme";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Stores the chosen theme on this device. "system" clears the override. */
export async function setThemeAction(value: string): Promise<void> {
  if (!isTheme(value)) return;
  const store = await cookies();
  if (value === "system") {
    store.delete(THEME_COOKIE);
    return;
  }
  store.set(THEME_COOKIE, value, { path: "/", maxAge: ONE_YEAR, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
}
