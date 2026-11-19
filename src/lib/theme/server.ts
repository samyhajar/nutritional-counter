import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";

import { isTheme, THEME_COOKIE, type Theme } from "./theme";

/** The theme for this request: the `nc.theme` cookie set by the switch in Settings, else the system's. */
export const getTheme = cache(async (): Promise<Theme> => {
  const store = await cookies();
  const value = store.get(THEME_COOKIE)?.value;
  return isTheme(value) ? value : "system";
});
