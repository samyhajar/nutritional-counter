"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setLocaleAction } from "@/lib/i18n/actions";
import { useI18n } from "@/lib/i18n/client";
import { LOCALE_NAMES, LOCALES } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils/cn";

/** Three pills: English · Deutsch · العربية. Saves the choice and re-renders the page in it. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div role="group" aria-label={t("settings.language")} className={cn("flex gap-2", className)}>
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={locale === code}
          disabled={pending}
          className={cn(
            "min-h-10 flex-1 rounded-full border px-3 text-[14px] font-medium transition-colors",
            locale === code ? "border-accent bg-accent-soft text-fg" : "border-border text-fg-muted",
          )}
          onClick={() =>
            startTransition(async () => {
              await setLocaleAction(code);
              router.refresh();
            })
          }
        >
          {LOCALE_NAMES[code]}
        </button>
      ))}
    </div>
  );
}
