import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession } from "./session";
import type { SessionPayload } from "./session";

// Central place every Server Action / route handler should call before doing
// anything role-sensitive — proxy.ts only does the optimistic redirect, this
// is the actual guard per Next's auth guide.
export const verifySession = cache(async (): Promise<SessionPayload> => {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
});
