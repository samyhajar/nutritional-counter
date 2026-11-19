"use client";

import { Moon, Sun, SunMoon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useI18n } from "@/lib/i18n/client";
import { setThemeAction } from "@/lib/theme/actions";
import { THEMES, type Theme } from "@/lib/theme/theme";
import { cn } from "@/lib/utils/cn";

const ICONS = { system: SunMoon, light: Sun, dark: Moon } as const;

/**
 * Three chips: System · Light · Dark. The page switches at once (data-theme on
 * <html>); the cookie makes the choice stick, server-rendered, so the next load
 * never flashes the wrong theme.
 */
export function ThemeSwitcher({ theme, className }: { theme: Theme; className?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [current, setCurrent] = useState<Theme>(theme);
  const [pending, startTransition] = useTransition();
  return (
    <div role="group" aria-label={t("settings.appearance")} className={cn("flex gap-2", className)}>
      {THEMES.map((value) => {
        const Icon = ICONS[value];
        return (
          <button
            key={value}
            type="button"
            aria-pressed={current === value}
            disabled={pending}
            className="chip flex-1"
            onClick={() => {
              setCurrent(value);
              if (value === "system") delete document.documentElement.dataset.theme;
              else document.documentElement.dataset.theme = value;
              startTransition(async () => {
                await setThemeAction(value);
                router.refresh();
              });
            }}
          >
            <Icon className="size-4" aria-hidden />
            {t(`theme.${value}`)}
          </button>
        );
      })}
    </div>
  );
}
