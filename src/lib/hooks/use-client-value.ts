"use client";

import { useSyncExternalStore } from "react";

const subscribeNever = () => () => {};

/**
 * Reads a browser-only value (feature detection, display-mode, storage) in a
 * hydration-safe way: the server snapshot is used during SSR and hydration,
 * then the client value takes over without a setState-in-effect cascade.
 * `compute` must return a primitive or a stable reference.
 */
export function useClientValue<T>(compute: () => T, serverValue: T): T {
  return useSyncExternalStore(subscribeNever, compute, () => serverValue);
}
