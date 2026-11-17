import "server-only";

import { cache } from "react";
import { ar as dfAr, de as dfDe, enGB as dfEn } from "date-fns/locale";
import { cookies, headers } from "next/headers";

import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, localeDir, negotiateLocale, type Locale } from "./locales";
import { createT, type Translate } from "./t";

const DATE_LOCALES = { en: dfEn, de: dfDe, ar: dfAr } as const;

/**
 * The locale for this request: the `nc.locale` cookie (set by the language
 * switcher and synced from the profile after sign-in), else the browser's
 * Accept-Language, else English.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const store = await cookies();
  const fromCookie = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const requestHeaders = await headers();
  return negotiateLocale(requestHeaders.get("accept-language")) ?? DEFAULT_LOCALE;
});

export interface I18n {
  locale: Locale;
  dir: "ltr" | "rtl";
  t: Translate;
  dateLocale: (typeof DATE_LOCALES)[Locale];
}

export async function getI18n(): Promise<I18n> {
  const locale = await getLocale();
  return { locale, dir: localeDir(locale), t: createT(locale), dateLocale: DATE_LOCALES[locale] };
}

export function dateLocaleFor(locale: Locale) {
  return DATE_LOCALES[locale];
}
