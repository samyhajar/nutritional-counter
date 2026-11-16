"use client";

import { Share, X } from "lucide-react";
import { useState } from "react";

import { useClientValue } from "@/lib/hooks/use-client-value";

const DISMISS_KEY = "nc.installHintDismissed";

function shouldOffer(): boolean {
  try {
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const dismissed = localStorage.getItem(DISMISS_KEY) === "1";
    return isIOS && !standalone && !dismissed;
  } catch {
    return false;
  }
}

/** Shown on iPhone Safari when the app is not yet on the Home Screen. */
export function InstallHint() {
  const offer = useClientValue(shouldOffer, false);
  const [dismissed, setDismissed] = useState(false);
  if (!offer || dismissed) return null;

  return (
    <div className="flex items-start gap-3 rounded-card border border-accent/40 bg-accent-soft p-3 text-[14px]">
      <Share className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
      <p className="flex-1">
        Add this app to your Home Screen for full-screen use and reminders: tap <strong>Share</strong>, then{" "}
        <strong>Add to Home Screen</strong>.
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        className="-m-1 flex size-9 items-center justify-center rounded-full text-fg-muted"
        onClick={() => {
          try {
            localStorage.setItem(DISMISS_KEY, "1");
          } catch {
            /* ignore */
          }
          setDismissed(true);
        }}
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
