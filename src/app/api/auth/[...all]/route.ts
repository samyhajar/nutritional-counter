import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse, type NextRequest } from "next/server";

import { getAuth } from "@/lib/auth/server";

/**
 * Better Auth handler. Constructed lazily so a build without env succeeds, and
 * a misconfigured deployment answers with a readable message instead of an
 * empty 500 (see also /api/health).
 */
function handle(method: "GET" | "POST", request: NextRequest) {
  try {
    return toNextJsHandler(getAuth())[method](request);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Auth is not configured";
    return NextResponse.json(
      { message: `Server misconfigured: ${message}. Check /api/health.` },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function GET(request: NextRequest) {
  return handle("GET", request);
}

export async function POST(request: NextRequest) {
  return handle("POST", request);
}
