"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { registerAction } from "@/features/account/server/actions";
import { initialActionState } from "@/features/profile/action-state";
import { useI18n } from "@/lib/i18n/client";

export function RegisterForm() {
  const { t, tr } = useI18n();
  const [state, action, pending] = useActionState(registerAction, initialActionState);
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <Field label={t("common.name")} htmlFor="name" error={tr(e.name)}>
        <Input id="name" name="name" autoComplete="name" required maxLength={60} />
      </Field>
      <Field label={t("auth.email")} htmlFor="email" error={tr(e.email)}>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
      </Field>
      <Field label={t("auth.password")} htmlFor="password" error={tr(e.password)} hint={t("register.passwordHint")}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} />
      </Field>
      <Field label={t("register.inviteCode")} htmlFor="inviteCode" error={tr(e.inviteCode)}>
        <Input id="inviteCode" name="inviteCode" autoComplete="off" autoCapitalize="none" required />
      </Field>
      {state.message && !state.ok ? (
        <p role="alert" className="text-[13px] text-danger">
          {tr(state.message)}
        </p>
      ) : null}
      <Button type="submit" size="lg" full disabled={pending}>
        {pending ? t("register.creating") : t("register.submit")}
      </Button>
    </form>
  );
}
