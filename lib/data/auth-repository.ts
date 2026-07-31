import type { User } from "@/lib/types";
import { userRepository } from "./user-repository";
import { hashPassword, hashPin } from "./pin";

// Credential checks run against the same localStorage-backed mock data as the
// rest of Phase 0, so this must run client-side (there's no server-side store
// yet to check against). Once monkey-pos-be exists, this repository's methods
// become POST /auth/pin-login and POST /auth/login calls instead.
export interface AuthRepository {
  verifyPin(userId: string, pin: string): Promise<User | null>;
  verifyPassword(email: string, password: string): Promise<User | null>;
}

class MockAuthRepository implements AuthRepository {
  async verifyPin(userId: string, pin: string): Promise<User | null> {
    const users = await userRepository.list();
    const user = users.find((u) => u.id === userId);
    if (!user || !user.isActive) return null;
    return user.pinHash === hashPin(pin) ? user : null;
  }

  async verifyPassword(email: string, password: string): Promise<User | null> {
    const users = await userRepository.list();
    const user = users.find((u) => u.email?.toLowerCase() === email.trim().toLowerCase());
    if (!user || !user.isActive || !user.passwordHash) return null;
    return user.passwordHash === hashPassword(password) ? user : null;
  }
}

export const authRepository: AuthRepository = new MockAuthRepository();
