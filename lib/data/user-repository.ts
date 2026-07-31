import { nanoid } from "nanoid";
import type { Role, User } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";
import { seedUsers } from "./seed";
import { hashPassword, hashPin } from "./pin";

const STORAGE_KEY = "monkey-pos:users";

export interface CreateUserInput {
  name: string;
  email: string | null;
  pin: string;
  // Only meaningful for OWNER_ADMIN/MANAGER; CASHIER stays PIN-only.
  password?: string | null;
  role: Role;
}

export type UpdateUserInput = Partial<Omit<CreateUserInput, "pin" | "password">> & {
  pin?: string;
  password?: string | null;
  isActive?: boolean;
};

export interface UserRepository {
  list(): Promise<User[]>;
  create(input: CreateUserInput): Promise<User>;
  update(id: string, input: UpdateUserInput): Promise<User>;
  remove(id: string): Promise<void>;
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
    const user: User = {
      id: `usr_${nanoid(8)}`,
      name: input.name,
      email: input.email,
      pinHash: hashPin(input.pin),
      passwordHash: input.password ? hashPassword(input.password) : null,
      role: input.role,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    this.write([...users, user]);
    return user;
  }

  async update(id: string, input: UpdateUserInput): Promise<User> {
    const users = this.read();
    let updated: User | undefined;
    const next = users.map((user) => {
      if (user.id !== id) return user;
      const { pin, password, ...rest } = input;
      updated = {
        ...user,
        ...rest,
        pinHash: pin ? hashPin(pin) : user.pinHash,
        passwordHash:
          password === undefined ? user.passwordHash : password ? hashPassword(password) : null,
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
