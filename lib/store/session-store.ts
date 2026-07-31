import { create } from "zustand";
import type { User } from "@/lib/types";

interface SessionState {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
}

// Phase 0 placeholder — Phase 1 replaces this with a store hydrated from a
// real session (cookie + GET /auth/me), populated after PIN/password login.
export const useSessionStore = create<SessionState>((set) => ({
  currentUser: null,
  setCurrentUser: (user) => set({ currentUser: user }),
}));
