"use client";

import { Fingerprint, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { authClient } from "@/lib/auth/client";
import { useClientValue } from "@/lib/hooks/use-client-value";
import { useI18n } from "@/lib/i18n/client";

export interface PasskeyRow {
  id: string;
  name: string | null;
}

export function SecurityPanel({ passkeys }: { passkeys: PasskeyRow[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const supported = useClientValue(() => "PublicKeyCredential" in window, false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    router.refresh();
  }

  async function addPasskey() {
    setBusy(true);
    setMessage(null);
    const result = await authClient.passkey.addPasskey({ name: deviceLabel() });
    setBusy(false);
    if (result?.error) {
      setMessage(t("security.addFailed"));
      return;
    }
    setMessage(t("security.added"));
    await load();
  }

  async function removePasskey(id: string) {
    if (!confirm(t("security.removeConfirm"))) return;
    setBusy(true);
    await authClient.passkey.deletePasskey({ id });
    setBusy(false);
    await load();
  }

  async function signOut() {
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }

  async function signOutEverywhere() {
    if (!confirm(t("security.signOutEverywhereConfirm"))) return;
    await authClient.revokeSessions();
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <Card>
      <CardTitle>{t("security.title")}</CardTitle>
      <CardHint className="mt-1">{t("security.hint")}</CardHint>

      <ul className="mt-3 flex flex-col divide-y divide-border">
        {passkeys.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-2">
            <div className="flex items-center gap-2 text-[15px]">
              <Fingerprint className="size-4 text-accent" aria-hidden />
              <span>{p.name || t("security.passkey")}</span>
            </div>
            <button
              type="button"
              aria-label={t("security.removePasskey", { name: p.name || "" })}
              className="flex size-11 items-center justify-center rounded-full text-fg-muted hover:text-danger"
              disabled={busy}
              onClick={() => removePasskey(p.id)}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </li>
        ))}
        {passkeys.length === 0 ? <li className="py-2 text-[13px] text-fg-muted">{t("security.noPasskeys")}</li> : null}
      </ul>

      {message ? <p className="mt-2 text-[13px] text-accent">{message}</p> : null}

      <div className="mt-3 flex flex-col gap-2">
        {supported ? (
          <Button variant="secondary" full onClick={addPasskey} disabled={busy}>
            <Fingerprint className="size-4" aria-hidden /> {t("security.addPasskey")}
          </Button>
        ) : null}
        <Button variant="ghost" full onClick={signOut}>
          {t("security.signOut")}
        </Button>
        <Button variant="ghost" full onClick={signOutEverywhere} className="text-danger">
          {t("security.signOutEverywhere")}
        </Button>
      </div>
    </Card>
  );
}

function deviceLabel(): string {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Macintosh/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows PC";
  if (/Android/.test(ua)) return "Android";
  return "Passkey";
}
