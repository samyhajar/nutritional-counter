import "server-only";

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

export interface OwnerSession {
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
  constructor(message = "Not the owner") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/**
 * Data-access-layer guard. Validates the session against the database and
 * checks that the user is the provisioned owner. Every server action, route
 * handler and protected page calls this; client-side guards are cosmetic.
 */
export async function getOwnerSession(): Promise<OwnerSession | null> {
  // Read request headers before touching env/config so Next treats the route
  // as request-time (dynamic) rather than trying to prerender it.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;

  const ownerId = getServerEnv().OWNER_USER_ID;
  if (ownerId && session.user.id !== ownerId) {
    return null;
  }
  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    sessionId: session.session.id,
  };
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireOwner(): Promise<OwnerSession> {
  const session = await getOwnerSession();
  if (!session) throw new UnauthorizedError();
  return session;
}

/** For pages and layouts: redirects to the login screen. */
export async function requireOwnerPage(): Promise<OwnerSession> {
  const session = await getOwnerSession();
  if (!session) redirect("/login");
  return session;
}
