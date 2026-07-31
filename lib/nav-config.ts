import type { LucideIcon } from "lucide-react";
import { LayoutGrid, UtensilsCrossed, Table2, Wallet, Users } from "lucide-react";
import type { Role } from "@/lib/types";
import { routeRoles } from "@/lib/route-roles";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
}

export const navItems: NavItem[] = [
  {
    href: "/tables",
    label: "Tables",
    icon: LayoutGrid,
    roles: routeRoles["/tables"],
  },
  {
    href: "/table-management",
    label: "Table Management",
    icon: Table2,
    roles: routeRoles["/table-management"],
  },
  {
    href: "/menu-management",
    label: "Menu Management",
    icon: UtensilsCrossed,
    roles: routeRoles["/menu-management"],
  },
  {
    href: "/shift",
    label: "Cash & Shift",
    icon: Wallet,
    roles: routeRoles["/shift"],
  },
  {
    href: "/users",
    label: "Users",
    icon: Users,
    roles: routeRoles["/users"],
  },
];
