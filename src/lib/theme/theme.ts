export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_COOKIE = "nc.theme";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

/** The page ground of each theme, for the browser chrome (theme-color) and the manifest. */
export const THEME_GROUND = { light: "#f5f7fb", dark: "#0f1218" } as const;
