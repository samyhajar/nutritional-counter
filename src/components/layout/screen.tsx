import type { ReactNode } from "react";

interface ScreenProps {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}

/** Standard mobile screen: sticky header under the status bar, scrollable body, room for the tab bar. */
export function Screen({ title, subtitle, action, children }: ScreenProps) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
      <header className="sticky top-0 z-30 bg-bg/95 pt-safe backdrop-blur px-safe">
        <div className="flex items-end justify-between gap-3 px-4 pb-3 pt-3">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{title}</h1>
            {subtitle ? <p className="text-[13px] text-fg-muted">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 px-4 pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+1rem)] px-safe">
        {children}
      </main>
    </div>
  );
}
