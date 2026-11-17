import "server-only";

import { timingSafeEqual } from "node:crypto";

import { getDb } from "@/lib/db/client";
import { getServerEnv } from "@/lib/env";
import { createAuth, type Auth } from "./create-auth";

let instance: Auth | undefined;

/**
 * A second Better Auth instance with sign-up enabled. It is only ever called
 * from the registration server action after the invite code has been checked;
 * the public /api/auth handler keeps sign-up disabled, so there is no
 * unauthenticated registration endpoint.
 */
export function getSignUpAuth(): Auth {
  if (!instance) {
    const env = getServerEnv();
    instance = createAuth({
      db: getDb(),
      baseURL: env.BETTER_AUTH_URL,
      secret: env.BETTER_AUTH_SECRET,
      allowSignUp: true,
    });
  }
  return instance;
}

/** Registration is open only while an invite code is configured. */
export function isRegistrationOpen(): boolean {
  return Boolean(getServerEnv().REGISTRATION_INVITE_CODE);
}

/** Constant-time comparison so response timing never reveals how much of the code matched. */
export function inviteCodeMatches(candidate: string): boolean {
  const expected = getServerEnv().REGISTRATION_INVITE_CODE;
  if (!expected) return false;
  const a = Buffer.from(candidate.trim(), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
