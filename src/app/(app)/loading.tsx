import { ScreenSkeleton } from "@/components/layout/screen-skeleton";

/**
 * Wraps every page in this group in a Suspense boundary. Without it, dynamic
 * routes are never prefetched and a tab tap waits for the whole server render
 * (see node_modules/next/dist/docs/01-app/02-guides/prefetching.md).
 */
export default function Loading() {
  return <ScreenSkeleton />;
}
