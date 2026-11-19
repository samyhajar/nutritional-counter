import type { ReactNode } from "react";

interface ScreenProps {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}

/**
 * Standard mobile screen: an opaque header under the status bar with a 1px hairline
 * (the same at every scroll depth: no blur, no shadow), a scrollable body of cards
 * 12px apart, and room for the tab bar.
 */
export function Screen({ title, subtitle, action, children }: ScreenProps) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-bg pt-safe">
        <div className="flex min-h-16 items-center justify-between gap-3 px-page py-3">
          <div className="min-w-0">
            <h1 className="truncate text-[28px] leading-tight">{title}</h1>
            {subtitle ? <p className="mt-0.5 truncate text-[14px] text-fg-muted">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-3 px-page pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+1.5rem)] pt-4">
        {children}
      </main>
    </div>
  );
}
