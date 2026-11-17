"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { DEFAULT_LOCALE, localeDir, type Locale } from "./locales";
import { createT, translateMaybe, type Translate } from "./t";

interface I18nContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  t: Translate;
  /** Translates a value that may be a message key or plain text. */
  tr: (value: string | undefined | null) => string | undefined;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18nContextValue>(() => {
    const t = createT(locale);
    return { locale, dir: localeDir(locale), t, tr: (v) => translateMaybe(t, v) };
  }, [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (ctx) return ctx;
  // Outside the provider (tests, isolated renders): English.
  const t = createT(DEFAULT_LOCALE);
  return { locale: DEFAULT_LOCALE, dir: "ltr", t, tr: (v) => translateMaybe(t, v) };
}
