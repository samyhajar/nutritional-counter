import { NextResponse } from "next/server";

import { dispatchReminders } from "@/features/notifications/server/dispatch";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * The reminder tick. Called every 15 minutes by the Neon relay function (and
 * once a day by Vercel's own cron as a fallback). Both send the shared secret
 * as a bearer token; without a matching CRON_SECRET nothing runs.
 */
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "CRON_SECRET is not set" }, { status: 503 });
  const auth = request.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });
  const report = await dispatchReminders();
  return NextResponse.json({ ok: true, at: new Date().toISOString(), ...report }, { headers: { "Cache-Control": "no-store" } });
}

export const GET = handle;
export const POST = handle;
