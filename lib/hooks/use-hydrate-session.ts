"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getSessionAction } from "@/lib/auth/actions";
import { userRepository } from "@/lib/data";
import { useSessionStore } from "@/lib/store/session-store";

// Runs once per hard page load inside the authenticated shell. proxy.ts
// already guarantees a valid session cookie got us here; this just re-derives
// the full User (name, role, etc.) from the mock repository since that's the
// only place profile data lives pre-backend, and Zustand doesn't persist
// across reloads.
export function useHydrateSession() {
  const currentUser = useSessionStore((state) => state.currentUser);
  const setCurrentUser = useSessionStore((state) => state.setCurrentUser);
  const setStatus = useSessionStore((state) => state.setStatus);
  const router = useRouter();
  // A ref (not the "loading" status) gates re-entry: gating on status would
  // make the effect depend on state it sets itself, re-triggering (and
  // cancelling) its own in-flight fetch on the very next render.
  const attempted = useRef(false);

  useEffect(() => {
    if (currentUser || attempted.current) return;
    attempted.current = true;

    let cancelled = false;
    setStatus("loading");

    (async () => {
      const session = await getSessionAction();
      if (!session) {
        if (!cancelled) {
          setStatus("unauthenticated");
          router.replace("/login");
        }
        return;
      }

      const users = await userRepository.list();
      const user = users.find((u) => u.id === session.userId) ?? null;
      if (cancelled) return;

      if (!user || !user.isActive) {
        setStatus("unauthenticated");
        router.replace("/login");
        return;
      }

      setCurrentUser(user);
    })();

    return () => {
      cancelled = true;
    };
  }, [currentUser, router, setCurrentUser, setStatus]);
}
