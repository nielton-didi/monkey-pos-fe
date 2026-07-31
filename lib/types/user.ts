export type Role = "OWNER_ADMIN" | "MANAGER" | "CASHIER";

export interface User {
  id: string;
  name: string;
  // Login identifier for every role — unique, distinct from the display name.
  username: string;
  email: string | null;
  passwordHash: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}
