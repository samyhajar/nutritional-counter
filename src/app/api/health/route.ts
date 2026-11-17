import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const REQUIRED = ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL"] as const;

/**
 * Deployment self-check: reports which required variables are missing (names
 * only, never values) and whether the database answers. Unauthenticated by
 * design so a broken deployment can still be diagnosed.
 */
export async function GET() {
  const missing = REQUIRED.filter((name) => !process.env[name]);
  let database: "ok" | "error" | "skipped" = "skipped";
  let databaseError: string | undefined;
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    try {
      // Probe the database directly so this check does not depend on the auth variables.
      await neon(databaseUrl)`select 1`;
      database = "ok";
    } catch (error) {
      database = "error";
      databaseError = error instanceof Error ? error.message.slice(0, 200) : "unknown";
    }
  }
  const ok = missing.length === 0 && database === "ok";
  return NextResponse.json(
    {
      ok,
      missing,
      database,
      databaseError,
      authUrl: process.env.BETTER_AUTH_URL ?? null,
      registration: process.env.REGISTRATION_INVITE_CODE ? "open-with-invite" : "closed",
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
