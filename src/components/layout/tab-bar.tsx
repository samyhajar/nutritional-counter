"use client";

import { Dumbbell, Home, Settings, TrendingUp, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils/cn";

const TABS = [
  { href: "/today", key: "nav.today", icon: Home },
  { href: "/food", key: "nav.food", icon: Utensils },
  { href: "/train", key: "nav.train", icon: Dumbbell },
  { href: "/progress", key: "nav.progress", icon: TrendingUp },
  { href: "/settings", key: "nav.settings", icon: Settings },
] as const;

export function TabBar() {
  const pathname = usePathname();
  const { t } = useI18n();
  return (
    <nav
      aria-label={t("nav.primary")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-safe pb-safe backdrop-blur"
    >
      <ul className="mx-auto flex h-tabbar max-w-lg items-stretch">
        {TABS.map(({ href, key, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full min-h-11 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-accent" : "text-fg-muted hover:text-fg",
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.4 : 2} aria-hidden />
                <span>{t(key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
