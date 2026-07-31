export type Role = "OWNER_ADMIN" | "MANAGER" | "CASHIER";

export interface User {
  id: string;
  name: string;
  email: string | null;
  pinHash: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}
