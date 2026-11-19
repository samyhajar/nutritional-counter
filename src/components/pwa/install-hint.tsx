"use client";

import { Share, X } from "lucide-react";
import { useState } from "react";

import { useClientValue } from "@/lib/hooks/use-client-value";
import { useI18n } from "@/lib/i18n/client";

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
  const { t } = useI18n();
  const offer = useClientValue(shouldOffer, false);
  const [dismissed, setDismissed] = useState(false);
  if (!offer || dismissed) return null;

  // Split the sentence around the two highlighted iOS menu names.
  const [before, afterShare = ""] = t("install.hint", { share: "\u0000", add: "\u0001" }).split("\u0000");
  const [middle, after = ""] = afterShare.split("\u0001");

  return (
    <div className="card flex items-start gap-3">
      <Share className="mt-0.5 size-5 shrink-0 text-fg-muted" aria-hidden />
      <p className="flex-1 text-[16px]">
        {before}
        <strong className="font-medium">{t("install.share")}</strong>
        {middle}
        <strong className="font-medium">{t("install.addToHome")}</strong>
        {after}
      </p>
      <button
        type="button"
        aria-label={t("common.dismiss")}
        className="-m-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-fg-muted hover:text-fg"
        onClick={() => {
          try {
            localStorage.setItem(DISMISS_KEY, "1");
          } catch {
            /* ignore */
          }
          setDismissed(true);
        }}
      >
        <X className="size-5" aria-hidden />
      </button>
    </div>
  );
}
