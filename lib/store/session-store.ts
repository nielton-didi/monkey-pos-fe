import { create } from "zustand";
import type { User } from "@/lib/types";

export type SessionStatus = "idle" | "loading" | "authenticated" | "unauthenticated";

interface SessionState {
  currentUser: User | null;
  status: SessionStatus;
  setCurrentUser: (user: User | null) => void;
  setStatus: (status: SessionStatus) => void;
}

// currentUser lives only in memory (not persisted), so a hard refresh starts
// "idle" again. useHydrateSession() (lib/hooks/use-hydrate-session.ts) then
// re-derives it from the session cookie + the mock user repository.
export const useSessionStore = create<SessionState>((set) => ({
  currentUser: null,
  status: "idle",
  setCurrentUser: (user) =>
    set({ currentUser: user, status: user ? "authenticated" : "unauthenticated" }),
  setStatus: (status) => set({ status }),
}));
