import type { LucideIcon } from "lucide-react";
import { LayoutGrid, UtensilsCrossed, Table2, Wallet, Users } from "lucide-react";
import type { Role } from "@/lib/types";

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
    roles: ["OWNER_ADMIN", "MANAGER", "CASHIER"],
  },
  {
    href: "/table-management",
    label: "Table Management",
    icon: Table2,
    roles: ["OWNER_ADMIN", "MANAGER"],
  },
  {
    href: "/menu-management",
    label: "Menu Management",
    icon: UtensilsCrossed,
    roles: ["OWNER_ADMIN", "MANAGER"],
  },
  {
    href: "/shift",
    label: "Cash & Shift",
    icon: Wallet,
    roles: ["OWNER_ADMIN", "MANAGER", "CASHIER"],
  },
  {
    href: "/users",
    label: "Users",
    icon: Users,
    roles: ["OWNER_ADMIN"],
  },
];
