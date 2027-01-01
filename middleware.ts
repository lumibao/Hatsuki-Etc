import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Edge gate for the private dashboard.
 *
 * This is defence in depth only: the authoritative check happens server-side in
 * every admin route (session token hashed in the database, re-validated per
 * request). Hiding the URL is never used as a security mechanism.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin")) return NextResponse.next();

  const isPublicAdminRoute = pathname === "/admin/login" || pathname.startsWith("/admin/login/");
  const hasSessionCookie = Boolean(request.cookies.get("htk_admin_session")?.value);

  if (!hasSessionCookie && !isPublicAdminRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
