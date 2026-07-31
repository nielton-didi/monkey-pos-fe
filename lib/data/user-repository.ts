import { nanoid } from "nanoid";
import type { Role, User } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";
import { seedUsers } from "./seed";
import { hashPassword } from "./password";

const STORAGE_KEY = "monkey-pos:users";

export interface CreateUserInput {
  name: string;
  username: string;
  email: string | null;
  password: string;
  role: Role;
}

export type UpdateUserInput = Partial<Omit<CreateUserInput, "password">> & {
  password?: string;
  isActive?: boolean;
};

export interface UserRepository {
  list(): Promise<User[]>;
  create(input: CreateUserInput): Promise<User>;
  update(id: string, input: UpdateUserInput): Promise<User>;
  remove(id: string): Promise<void>;
}

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

class LocalStorageUserRepository implements UserRepository {
  private read(): User[] {
    return readStorage(STORAGE_KEY, seedUsers);
  }

  private write(users: User[]): void {
    writeStorage(STORAGE_KEY, users);
  }

  async list(): Promise<User[]> {
    return this.read();
  }

  async create(input: CreateUserInput): Promise<User> {
    const users = this.read();
    const username = normalizeUsername(input.username);
    if (users.some((u) => normalizeUsername(u.username) === username)) {
      throw new Error(`Username "${input.username}" is already taken`);
    }

    const user: User = {
      id: `usr_${nanoid(8)}`,
      name: input.name,
      username,
      email: input.email,
      passwordHash: hashPassword(input.password),
      role: input.role,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    this.write([...users, user]);
    return user;
  }

  async update(id: string, input: UpdateUserInput): Promise<User> {
    const users = this.read();
    if (input.username) {
      const username = normalizeUsername(input.username);
      if (users.some((u) => u.id !== id && normalizeUsername(u.username) === username)) {
        throw new Error(`Username "${input.username}" is already taken`);
      }
    }

    let updated: User | undefined;
    const next = users.map((user) => {
      if (user.id !== id) return user;
      const { password, username, ...rest } = input;
      updated = {
        ...user,
        ...rest,
        username: username ? normalizeUsername(username) : user.username,
        passwordHash: password ? hashPassword(password) : user.passwordHash,
      };
      return updated;
    });
    if (!updated) throw new Error(`User ${id} not found`);
    this.write(next);
    return updated;
  }

  async remove(id: string): Promise<void> {
    this.write(this.read().filter((user) => user.id !== id));
  }
}

export const userRepository: UserRepository = new LocalStorageUserRepository();
