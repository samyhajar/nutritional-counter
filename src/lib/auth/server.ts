import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getDb } from "@/lib/db/client";
import { getServerEnv } from "@/lib/env";
import { createAuth, type Auth } from "./create-auth";

let instance: Auth | undefined;

export function getAuth(): Auth {
  if (!instance) {
    const env = getServerEnv();
    instance = createAuth({
      db: getDb(),
      baseURL: env.BETTER_AUTH_URL,
      secret: env.BETTER_AUTH_SECRET,
    });
  }
  return instance;
}

export interface UserSession {
  userId: string;
  email: string;
  name: string;
  sessionId: string;
}

export class UnauthorizedError extends Error {
  readonly status = 401;
  constructor(message = "Not signed in") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  readonly status = 403;
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/**
 * Data-access-layer guard. Validates the session against the database. Every
 * server action, route handler and protected page calls this and scopes all
 * queries by the returned userId; client-side guards are cosmetic.
 *
 * Wrapped in React `cache()` so the layout, the page and `generateMetadata` of
 * one request share a single database lookup instead of three.
 */
export const getUserSession = cache(async (): Promise<UserSession | null> => {
  // Read request headers before touching env/config so Next treats the route
  // as request-time (dynamic) rather than trying to prerender it.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    sessionId: session.session.id,
  };
});

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireUser(): Promise<UserSession> {
  const session = await getUserSession();
  if (!session) throw new UnauthorizedError();
  return session;
}

/** For pages and layouts: redirects to the login screen. */
export async function requireUserPage(): Promise<UserSession> {
  const session = await getUserSession();
  if (!session) redirect("/login");
  return session;
}
