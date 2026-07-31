export type Role = "OWNER_ADMIN" | "MANAGER" | "CASHIER";

export interface User {
  id: string;
  name: string;
  email: string | null;
  pinHash: string;
  // Only OWNER_ADMIN/MANAGER get email+password back-office login; CASHIER is PIN-only.
  passwordHash: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
}
