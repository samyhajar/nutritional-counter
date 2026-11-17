import type { Locale } from "@/lib/i18n/locales";

interface NamedFood {
  name: string;
  nameDe?: string | null;
}

/** The catalog name to show: German when the user reads German and the Swiss table has it, else English. */
export function foodDisplayName(food: NamedFood, locale: Locale): string {
  return locale === "de" && food.nameDe ? food.nameDe : food.name;
}

/** The other-language name for a subtitle, or null when it would repeat the main name. */
export function foodSecondaryName(food: NamedFood, locale: Locale): string | null {
  const main = foodDisplayName(food, locale);
  const other = locale === "de" ? food.name : food.nameDe;
  return other && other !== main ? other : null;
}
