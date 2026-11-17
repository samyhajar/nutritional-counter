import { describe, expect, it } from "vitest";

import { localizeExercise } from "@/features/training/domain/localize";
import { expandWord } from "@/features/nutrition/domain/search-synonyms";
import { negotiateLocale } from "@/lib/i18n/locales";
import { ar } from "@/lib/i18n/messages/ar";
import { de } from "@/lib/i18n/messages/de";
import { en } from "@/lib/i18n/messages/en";
import { createT, isMessageKey, translateMaybe } from "@/lib/i18n/t";

describe("message catalogs", () => {
  it("German and Arabic cover every English key with non-empty text", () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(de[key], `de ${key}`).toBeTruthy();
      expect(ar[key], `ar ${key}`).toBeTruthy();
    }
  });

  it("keeps the same placeholders in every language", () => {
    const placeholders = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(de[key]), `de ${key}`).toEqual(placeholders(en[key]));
      expect(placeholders(ar[key]), `ar ${key}`).toEqual(placeholders(en[key]));
    }
  });
});

describe("createT", () => {
  it("interpolates parameters and falls back to English", () => {
    expect(createT("de")("today.proteinToGo", { grams: 42 })).toBe("Noch 42 g Eiweiß.");
    expect(createT("ar")("macro.of", { target: 130 })).toBe("من 130 غ");
    expect(createT("en")("weekday.3")).toBe("Wednesday");
  });

  it("translateMaybe passes plain text through and resolves keys", () => {
    const t = createT("de");
    expect(isMessageKey("validation.heightMin")).toBe(true);
    expect(translateMaybe(t, "validation.heightMin")).toBe("Die Größe muss mindestens 100 cm sein");
    expect(translateMaybe(t, "Open Food Facts is down")).toBe("Open Food Facts is down");
    expect(translateMaybe(t, undefined)).toBeUndefined();
  });
});

describe("negotiateLocale", () => {
  it("picks the best supported language from Accept-Language", () => {
    expect(negotiateLocale("de-AT,de;q=0.9,en;q=0.8")).toBe("de");
    expect(negotiateLocale("ar-EG,ar;q=0.9")).toBe("ar");
    expect(negotiateLocale("fr-FR,fr;q=0.9")).toBe("en");
    expect(negotiateLocale(null)).toBe("en");
  });
});

describe("localizeExercise", () => {
  const base = {
    id: "x",
    slug: "leg-press",
    name: "Leg press",
    nameDe: "Beinpresse",
    cues: ["Feet shoulder width."],
    mistakes: ["Knees caving."],
    i18n: { de: { name: "Beinpresse", cues: ["Füße schulterbreit."], mistakes: [] }, ar: { name: "ضغط الأرجل", cues: ["القدمان بعرض الكتفين."], mistakes: ["انهيار الركبتين."] } },
  } as unknown as Parameters<typeof localizeExercise>[0];

  it("overlays the translation and falls back field by field", () => {
    const deEx = localizeExercise(base, "de");
    expect(deEx.name).toBe("Beinpresse");
    expect(deEx.nameEn).toBe("Leg press");
    expect(deEx.cues).toEqual(["Füße schulterbreit."]);
    expect(deEx.mistakes).toEqual(["Knees caving."]);
    const arEx = localizeExercise(base, "ar");
    expect(arEx.name).toBe("ضغط الأرجل");
    expect(arEx.mistakes).toEqual(["انهيار الركبتين."]);
    expect(localizeExercise(base, "en").name).toBe("Leg press");
  });
});

describe("Arabic food search", () => {
  it("maps Arabic words, with or without the article, to the catalog's words", () => {
    expect(expandWord("دجاج")).toContain("chicken");
    expect(expandWord("الدجاج")).toContain("chicken");
    expect(expandWord("أرز")).toContain("rice");
    expect(expandWord("البيض")).toContain("egg");
  });
});
