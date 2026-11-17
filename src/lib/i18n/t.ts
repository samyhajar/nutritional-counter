import type { Locale } from "./locales";
import { ar } from "./messages/ar";
import { de } from "./messages/de";
import { en, type MessageKey, type Messages } from "./messages/en";

export type { MessageKey, Messages };

export const MESSAGES: Record<Locale, Messages> = { en, de, ar };

export type Params = Record<string, string | number>;
export type Translate = (key: MessageKey, params?: Params) => string;

/** Builds a translator for one locale with `{name}` interpolation and English fallback. */
export function createT(locale: Locale): Translate {
  const messages = MESSAGES[locale];
  return (key, params) => {
    let text = messages[key] || en[key] || key;
    if (params) {
      for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value));
    }
    return text;
  };
}

export function isMessageKey(value: unknown): value is MessageKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(en, value);
}

/**
 * Translates a value that may be a message key (validation errors and action
 * results travel as keys) or already human text (e.g. a provider error).
 */
export function translateMaybe(t: Translate, value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  return isMessageKey(value) ? t(value) : value;
}
