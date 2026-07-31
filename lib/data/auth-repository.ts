import type { User } from "@/lib/types";
import { userRepository } from "./user-repository";
import { hashPassword } from "./password";

// Credential checks run against the same localStorage-backed mock data as the
// rest of Phase 0, so this must run client-side (there's no server-side store
// yet to check against). Once monkey-pos-be exists, this becomes a real
// POST /auth/login call instead.
export interface AuthRepository {
  verifyCredentials(username: string, password: string): Promise<User | null>;
}

class MockAuthRepository implements AuthRepository {
  async verifyCredentials(username: string, password: string): Promise<User | null> {
    const users = await userRepository.list();
    const normalized = username.trim().toLowerCase();
    const user = users.find((u) => u.username.toLowerCase() === normalized);
    if (!user || !user.isActive) return null;
    return user.passwordHash === hashPassword(password) ? user : null;
  }
}

export const authRepository: AuthRepository = new MockAuthRepository();
