"use server";

import type { Role } from "@/lib/types";
import { createSession, deleteSession, getSession } from "./session";

// PIN/password matching happens client-side against the localStorage mock
// repository (that's the only place mock user data lives pre-backend) — see
// lib/data/auth-repository.ts. This action only mints the session cookie for
// an already-verified user, standing in for what POST /auth/pin-login and
// POST /auth/login will do server-side once monkey-pos-be exists.
export async function loginAction(userId: string, role: Role): Promise<void> {
  await createSession(userId, role);
}

export async function logoutAction(): Promise<void> {
  await deleteSession();
}

// Stand-in for GET /auth/me: lets the client rehydrate who's logged in after
// a refresh without persisting the full user profile in localStorage.
export async function getSessionAction(): Promise<{ userId: string; role: Role } | null> {
  const session = await getSession();
  if (!session) return null;
  return { userId: session.userId, role: session.role };
}
