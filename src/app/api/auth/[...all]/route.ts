import { toNextJsHandler } from "better-auth/next-js";
import type { NextRequest } from "next/server";

import { getAuth } from "@/lib/auth/server";

function handler() {
  return toNextJsHandler(getAuth());
}

export async function GET(request: NextRequest) {
  return handler().GET(request);
}

export async function POST(request: NextRequest) {
  return handler().POST(request);
}
