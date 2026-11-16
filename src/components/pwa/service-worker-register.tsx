"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        /* registration failures are non-fatal; the app works without the worker */
      });
    // Home-screen web apps are exempt from Safari's 7-day purge, but ask anyway.
    navigator.storage?.persist?.().catch(() => undefined);
  }, []);
  return null;
}
