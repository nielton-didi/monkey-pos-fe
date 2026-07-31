import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Phase 0 stub — Phase 1 wires this up to redirect unauthenticated requests
// to /login once real sessions exist (see the plan's Phase 1 section).
// Every Server Action / route handler must still independently verify the
// session via a verifySession() DAL helper; this proxy is only the outer
// redirect-if-unauthenticated check, not the source of truth.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature required by the proxy file convention
export function proxy(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
