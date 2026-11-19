"use client";

import { BellOff, BellRing } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";

import { sendTestPushAction, subscribePushAction, unsubscribePushAction } from "../server/actions";

type DeviceState = "checking" | "unsupported" | "install" | "denied" | "off" | "on";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

/** This device's part of the reminders card: turn push on or off here, send a test. */
export function PushToggle({ publicKey }: { publicKey: string | null }) {
  const { t } = useI18n();
  const [state, setState] = useState<DeviceState>("checking");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setState(isIOS && !standalone ? "install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setState("denied");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      if (!cancelled) setState(existing ? "on" : "off");
    })().catch(() => setState("unsupported"));
    return () => {
      cancelled = true;
    };
  }, []);

  async function turnOn() {
    if (!publicKey) return;
    setBusy(true);
    setNote(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
      const result = await subscribePushAction(subscription.toJSON());
      if (!result.ok) {
        await subscription.unsubscribe();
        setNote(t("reminders.testFailed"));
        return;
      }
      setState("on");
    } catch {
      setNote(t("reminders.testFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setNote(null);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await unsubscribePushAction(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  }

  async function sendTest() {
    setBusy(true);
    setNote(null);
    try {
      const result = await sendTestPushAction();
      setNote(result.ok ? t("reminders.testSent") : t("reminders.testFailed"));
    } finally {
      setBusy(false);
    }
  }

  if (!publicKey) return <p className="text-[16px] text-fg-muted">{t("reminders.notConfigured")}</p>;
  if (state === "checking") return <p className="text-[16px] text-fg-muted">…</p>;
  if (state === "install") return <p className="text-[16px]">{t("reminders.installFirst")}</p>;
  if (state === "unsupported") return <p className="text-[16px] text-fg-muted">{t("reminders.notSupported")}</p>;
  if (state === "denied") return <p className="text-[16px] text-warn">{t("reminders.denied")}</p>;

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-[16px]">
        {state === "on" ? <BellRing className="size-5 text-ok" aria-hidden /> : <BellOff className="size-5 text-fg-muted" aria-hidden />}
        {state === "on" ? t("reminders.on") : t("reminders.off")}
      </p>
      <div className="flex flex-col gap-2">
        {state === "on" ? (
          <>
            <Button variant="secondary" full onClick={sendTest} disabled={busy}>
              {t("reminders.sendTest")}
            </Button>
            <Button variant="quiet" full onClick={turnOff} disabled={busy}>
              {t("reminders.turnOff")}
            </Button>
          </>
        ) : (
          <Button full onClick={turnOn} disabled={busy}>
            {t("reminders.turnOn")}
          </Button>
        )}
      </div>
      {note ? (
        <p role="status" className="text-[14px] font-medium">
          {note}
        </p>
      ) : null}
    </div>
  );
}
