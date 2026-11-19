"use client";

import { Fingerprint, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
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
      <CardText className="mt-1">{t("security.hint")}</CardText>

      <ul className="mt-4 flex flex-col divide-y divide-border">
        {passkeys.map((p) => (
          <li key={p.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
            <div className="flex items-center gap-3 text-[16px]">
              <Fingerprint className="size-5 text-fg-muted" aria-hidden />
              <span>{p.name || t("security.passkey")}</span>
            </div>
            <button
              type="button"
              aria-label={t("security.removePasskey", { name: p.name || "" })}
              className="flex size-11 items-center justify-center rounded-full text-fg-muted hover:text-fg"
              disabled={busy}
              onClick={() => removePasskey(p.id)}
            >
              <Trash2 className="size-5" aria-hidden />
            </button>
          </li>
        ))}
        {passkeys.length === 0 ? <li className="py-2 text-[16px]">{t("security.noPasskeys")}</li> : null}
      </ul>

      {message ? <p role="status" className="mt-3 text-[14px] font-medium text-fg">{message}</p> : null}

      <ChangePasswordForm />

      <div className="mt-4 flex flex-col gap-2">
        {supported ? (
          <Button variant="secondary" full onClick={addPasskey} disabled={busy}>
            <Fingerprint className="size-4" aria-hidden /> {t("security.addPasskey")}
          </Button>
        ) : null}
        <Button variant="secondary" full onClick={signOut}>
          {t("security.signOut")}
        </Button>
        <Button variant="danger" full onClick={signOutEverywhere}>
          {t("security.signOutEverywhere")}
        </Button>
      </div>
    </Card>
  );
}

/**
 * Password change while signed in. The app sends no email, so this and the
 * owner's terminal reset are the only ways to get a new password.
 */
function ChangePasswordForm() {
  const { t } = useI18n();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmNext, setConfirmNext] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setDone(false);
    if (next.length < 12) {
      setError(t("security.passwordShort"));
      return;
    }
    if (next !== confirmNext) {
      setError(t("security.passwordMismatch"));
      return;
    }
    setBusy(true);
    const result = await authClient.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    });
    setBusy(false);
    if (result.error) {
      setError(result.error.status === 400 ? t("security.passwordWrong") : t("security.passwordFailed"));
      return;
    }
    setCurrent("");
    setNext("");
    setConfirmNext("");
    setDone(true);
  }

  return (
    <details className="mt-3">
      <summary className="link inline-flex min-h-11 cursor-pointer list-none items-center text-[14px]">{t("security.changePassword")}</summary>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-3" noValidate>
        <Field label={t("security.currentPassword")} htmlFor="current-password">
          <Input
            id="current-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </Field>
        <Field label={t("security.newPassword")} htmlFor="new-password" hint={t("register.passwordHint")}>
          <Input
            id="new-password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </Field>
        <Field label={t("security.confirmPassword")} htmlFor="confirm-password" error={error ?? undefined}>
          <Input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            value={confirmNext}
            onChange={(e) => setConfirmNext(e.target.value)}
          />
        </Field>
        {done ? (
          <p role="status" className="text-[14px] font-medium text-fg">
            {t("security.passwordChanged")}
          </p>
        ) : null}
        <Button type="submit" variant="secondary" full disabled={busy}>
          {busy ? t("security.changingPassword") : t("security.changePassword")}
        </Button>
      </form>
    </details>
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
