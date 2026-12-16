import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_SESSION_COOKIE } from "@/lib/server/auth/cookie";

// Optimistic check only (analytics_roadmap.md 9.3): an /admin request without
// the session cookie goes to the sign-in page. No database call here; the real
// check is verifySession() in every admin page, action and data function.
// The matcher keeps this off every public page.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login" || request.cookies.has(ADMIN_SESSION_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
