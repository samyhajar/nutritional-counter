"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { registerAction } from "@/features/account/server/actions";
import { initialActionState } from "@/features/profile/action-state";

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initialActionState);
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <Field label="Name" htmlFor="name" error={e.name}>
        <Input id="name" name="name" autoComplete="name" required maxLength={60} />
      </Field>
      <Field label="Email" htmlFor="email" error={e.email}>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
      </Field>
      <Field label="Password" htmlFor="password" error={e.password} hint="At least 12 characters. A passphrase works well.">
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} />
      </Field>
      <Field label="Invite code" htmlFor="inviteCode" error={e.inviteCode}>
        <Input id="inviteCode" name="inviteCode" autoComplete="off" autoCapitalize="none" required />
      </Field>
      {state.message && !state.ok ? (
        <p role="alert" className="text-[13px] text-danger">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" size="lg" full disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
