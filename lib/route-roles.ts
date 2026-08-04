import type { Role } from "@/lib/types";

// Single source of truth for which roles can reach which top-level route —
// consumed by nav-config.ts (to filter the sidebar) and proxy.ts (to
// actually gate access), so the two can't drift apart.
export const routeRoles: Record<string, Role[]> = {
  "/tables": ["OWNER_ADMIN", "MANAGER", "CASHIER"],
  "/table-management": ["OWNER_ADMIN", "MANAGER"],
  "/menu-management": ["OWNER_ADMIN", "MANAGER"],
  "/shift": ["OWNER_ADMIN", "MANAGER", "CASHIER"],
  "/suppliers": ["OWNER_ADMIN", "MANAGER", "CASHIER"],
  "/users": ["OWNER_ADMIN"],
};
