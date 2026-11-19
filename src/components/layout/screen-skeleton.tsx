import { cn } from "@/lib/utils/cn";

/**
 * Instant loading state for every app screen. It is prefetched with the route,
 * so a tab tap paints immediately while the server renders the real screen.
 * Deliberately free of translated text and request data so it can be prefetched.
 */
export function ScreenSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col" role="status" aria-busy="true">
      <header className="sticky top-0 z-30 border-b border-border bg-bg pt-safe">
        <div className="flex min-h-16 flex-col justify-center px-page py-3">
          <Bone className="h-7 w-40" />
          <Bone className="mt-2 h-3.5 w-56" />
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-3 px-page pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+1.5rem)] pt-4">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="card">
            <Bone className="h-4 w-32" />
            <Bone className="mt-3 h-3.5 w-full" />
            <Bone className="mt-2 h-3.5 w-4/5" />
            {i === 0 ? <Bone className="mt-4 h-12 w-full rounded-full" /> : null}
          </div>
        ))}
      </main>
    </div>
  );
}

function Bone({ className }: { className?: string }) {
  return <div className={cn("bone", className)} aria-hidden />;
}
