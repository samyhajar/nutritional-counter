import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Coarse, optimistic routing guard: redirects based on the presence of the
 * session cookie only. It does NOT validate the session; every page, server
 * action and route handler performs its own check via requireUser().
 */
export function proxy(request: NextRequest) {
  // Server actions (POST with a Next-Action header) must reach their page: a redirect
  // would hand the client HTML instead of the action result. The actions check the
  // session themselves via requireUser().
  if (request.headers.has("next-action")) {
    const passthrough = NextResponse.next();
    passthrough.headers.set("Cache-Control", "private, no-store");
    return passthrough;
  }
  const hasSessionCookie = Boolean(getSessionCookie(request, { cookiePrefix: "nc" }));
  const { pathname } = request.nextUrl;
  const isPublicRoute = pathname === "/login" || pathname === "/register";

  if (!hasSessionCookie && !isPublicRoute) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  if (hasSessionCookie && isPublicRoute) {
    return NextResponse.redirect(new URL("/today", request.url));
  }

  const response = NextResponse.next();
  // Authenticated HTML must never be cached by browsers, proxies or the service worker.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|icons|sw\\.js|manifest\\.webmanifest|favicon\\.ico|.*\\.(?:png|svg|jpg|jpeg|webp|ico|txt|woff2?)$).*)",
  ],
};
