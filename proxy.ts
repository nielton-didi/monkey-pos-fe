import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/jwt";
import { routeRoles } from "@/lib/route-roles";

const publicRoutes = ["/login"];

function matchesRoute(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

// Optimistic checks only: decrypts the session cookie's signed payload
// (userId + role) and redirects, but never touches the mock/real data store.
// Every Server Action / route handler must still call verifySession() from
// lib/auth/dal.ts independently — see the plan's Phase 1 section.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublicRoute = publicRoutes.some((route) => matchesRoute(pathname, route));
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session && !isPublicRoute) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (session && isPublicRoute) {
    return NextResponse.redirect(new URL("/tables", request.url));
  }

  if (session) {
    const gatedRoute = Object.keys(routeRoles).find((route) => matchesRoute(pathname, route));
    if (gatedRoute && !routeRoles[gatedRoute].includes(session.role)) {
      return NextResponse.redirect(new URL("/tables", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
