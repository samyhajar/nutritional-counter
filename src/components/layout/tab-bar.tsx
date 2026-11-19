"use client";

import { Dumbbell, Home, Settings, TrendingUp, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";

import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils/cn";

const TABS = [
  { href: "/today", key: "nav.today", icon: Home },
  { href: "/food", key: "nav.food", icon: Utensils },
  { href: "/train", key: "nav.train", icon: Dumbbell },
  { href: "/progress", key: "nav.progress", icon: TrendingUp },
  { href: "/settings", key: "nav.settings", icon: Settings },
] as const;

/**
 * Five tabs on an opaque ground with a 1px hairline above. The current tab is the
 * ink at 500; a 2px bar marks it and travels to the next tab by transform alone
 * (240ms, jumps under reduced motion and on the first paint).
 */
export function TabBar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const listRef = useRef<HTMLUListElement>(null);
  const [ind, setInd] = useState<{ x: number; w: number; jump: boolean } | null>(null);
  const activeIndex = TABS.findIndex(({ href }) => pathname === href || pathname.startsWith(`${href}/`));

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = (jump: boolean) => {
      const item = list.children[activeIndex] as HTMLElement | undefined;
      if (!item) {
        setInd(null);
        return;
      }
      setInd({ x: item.offsetLeft, w: item.offsetWidth, jump });
    };
    // The first measurement and any resize land without travelling; a tab change travels.
    measure(ind === null);
    const ro = new ResizeObserver(() => measure(true));
    ro.observe(list);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-measure when the active tab changes only
  }, [activeIndex]);

  return (
    <nav aria-label={t("nav.primary")} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg px-safe pb-safe">
      <ul ref={listRef} className="relative mx-auto flex h-tabbar max-w-lg items-stretch">
        {ind ? <span aria-hidden className={cn("tab-ind", ind.jump && "is-jump")} style={{ "--x": `${ind.x}px`, "--w": `${ind.w}px` } as React.CSSProperties} /> : null}
        {TABS.map(({ href, key, icon: Icon }, i) => {
          const active = i === activeIndex;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full min-h-11 flex-col items-center justify-center gap-1 text-[13px] font-medium leading-none transition-colors duration-[var(--m-out)]",
                  active ? "text-accent" : "text-fg-muted hover:text-fg",
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
                <span>{t(key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
