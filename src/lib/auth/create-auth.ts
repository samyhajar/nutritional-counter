import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

import type { Db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24; // refresh daily

export interface CreateAuthOptions {
  db: Db;
  baseURL: string;
  secret: string;
  /** Only the one-time provisioning script enables sign-up. */
  allowSignUp?: boolean;
}

/**
 * Shared Better Auth factory. The app instance has sign-up disabled; the
 * provisioning script builds a second instance with sign-up enabled, so no
 * public registration path ever exists in the deployed app.
 */
export function createAuth({ db, baseURL, secret, allowSignUp = false }: CreateAuthOptions) {
  const url = new URL(baseURL);
  const isProduction = process.env.NODE_ENV === "production";

  return betterAuth({
    appName: "Nutritional Counter",
    baseURL,
    secret,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: !allowSignUp,
      minPasswordLength: 12,
      maxPasswordLength: 256,
      requireEmailVerification: false,
      revokeSessionsOnPasswordReset: true,
    },
    session: {
      expiresIn: SESSION_MAX_AGE_SECONDS,
      updateAge: SESSION_UPDATE_AGE_SECONDS,
      // No cookie cache: every request validates against the database so that
      // revocation from Settings takes effect immediately.
      cookieCache: { enabled: false },
    },
    rateLimit: {
      enabled: isProduction,
      storage: "database",
      modelName: "rateLimit",
      window: 10,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-in/passkey": { window: 60, max: 10 },
        "/passkey/add-passkey": { window: 60, max: 5 },
      },
    },
    advanced: {
      cookiePrefix: "nc",
      useSecureCookies: isProduction,
      database: { generateId: "uuid" },
    },
    trustedOrigins: [url.origin],
    plugins: [
      passkey({
        rpID: url.hostname,
        rpName: "Nutritional Counter",
        origin: url.origin,
        authenticatorSelection: {
          residentKey: "preferred",
          userVerification: "preferred",
        },
      }),
      // Must stay last so server actions can set cookies.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
