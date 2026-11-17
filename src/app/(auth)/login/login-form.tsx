"use client";

import { Fingerprint } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";
import { useClientValue } from "@/lib/hooks/use-client-value";
import { syncLocaleAction } from "@/lib/i18n/actions";
import { useI18n } from "@/lib/i18n/client";

export function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"password" | "passkey" | null>(null);
  const passkeySupported = useClientValue(() => "PublicKeyCredential" in window, false);

  function nextPath(): string {
    const next = params.get("next");
    return next && next.startsWith("/") && !next.startsWith("//") ? next : "/today";
  }

  async function signInWithPassword(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy("password");
    const result = await authClient.signIn.email({ email, password });
    if (result.error) {
      setBusy(null);
      setError(result.error.status === 429 ? t("auth.tooManyAttempts") : t("auth.signInFailed"));
      return;
    }
    await syncLocaleAction();
    router.replace(nextPath() as "/today");
    router.refresh();
  }

  async function signInWithPasskey() {
    setError(null);
    setBusy("passkey");
    const result = await authClient.signIn.passkey();
    if (result?.error) {
      setBusy(null);
      setError(t("auth.passkeyFailed"));
      return;
    }
    await syncLocaleAction();
    router.replace(nextPath() as "/today");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {passkeySupported ? (
        <Button size="lg" full onClick={signInWithPasskey} disabled={busy !== null}>
          <Fingerprint className="size-5" aria-hidden />
          {busy === "passkey" ? t("auth.waitingPasskey") : t("auth.signInPasskey")}
        </Button>
      ) : null}

      <form onSubmit={signInWithPassword} className="flex flex-col gap-4" noValidate>
        <Field label={t("auth.email")} htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username webauthn"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label={t("auth.password")} htmlFor="password" error={error ?? undefined}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Button type="submit" variant={passkeySupported ? "secondary" : "primary"} size="lg" full disabled={busy !== null}>
          {busy === "password" ? t("auth.signingIn") : t("auth.signInPassword")}
        </Button>
      </form>
    </div>
  );
}
