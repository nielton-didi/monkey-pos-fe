import { nanoid } from "nanoid";
import type { RestaurantTable, TableType } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";
import { seedTables } from "./seed";

const STORAGE_KEY = "monkey-pos:tables";

function codePrefix(type: TableType): string {
  return type === "DINE_IN" ? "TB" : "TA";
}

function nextCode(existing: RestaurantTable[], type: TableType): string {
  const prefix = codePrefix(type);
  const maxN = existing
    .filter((t) => t.type === type)
    .reduce((max, t) => {
      const match = t.code.match(new RegExp(`^${prefix}(\\d+)$`));
      const n = match ? parseInt(match[1], 10) : 0;
      return Math.max(max, n);
    }, 0);
  return `${prefix}${String(maxN + 1).padStart(2, "0")}`;
}

export interface CreateTableInput {
  type: TableType;
  name?: string;
}

export interface TableRepository {
  list(): Promise<RestaurantTable[]>;
  create(input: CreateTableInput): Promise<RestaurantTable>;
  rename(id: string, name: string): Promise<RestaurantTable>;
  remove(id: string): Promise<void>;
  setStatus(id: string, status: RestaurantTable["status"], currentOrderId: string | null): Promise<RestaurantTable>;
}

class LocalStorageTableRepository implements TableRepository {
  private read(): RestaurantTable[] {
    return readStorage(STORAGE_KEY, seedTables);
  }

  private write(tables: RestaurantTable[]): void {
    writeStorage(STORAGE_KEY, tables);
  }

  async list(): Promise<RestaurantTable[]> {
    return this.read();
  }

  async create(input: CreateTableInput): Promise<RestaurantTable> {
    const tables = this.read();
    const code = nextCode(tables, input.type);
    const table: RestaurantTable = {
      id: `tbl_${nanoid(8)}`,
      code,
      name: input.name?.trim() || code,
      type: input.type,
      status: "VACANT",
      currentOrderId: null,
    };
    this.write([...tables, table]);
    return table;
  }

  async rename(id: string, name: string): Promise<RestaurantTable> {
    const tables = this.read();
    let updated: RestaurantTable | undefined;
    const next = tables.map((t) => {
      if (t.id !== id) return t;
      updated = { ...t, name };
      return updated;
    });
    if (!updated) throw new Error(`Table ${id} not found`);
    this.write(next);
    return updated;
  }

  async remove(id: string): Promise<void> {
    const tables = this.read();
    this.write(tables.filter((t) => t.id !== id));
  }

  async setStatus(
    id: string,
    status: RestaurantTable["status"],
    currentOrderId: string | null
  ): Promise<RestaurantTable> {
    const tables = this.read();
    let updated: RestaurantTable | undefined;
    const next = tables.map((t) => {
      if (t.id !== id) return t;
      updated = { ...t, status, currentOrderId };
      return updated;
    });
    if (!updated) throw new Error(`Table ${id} not found`);
    this.write(next);
    return updated;
  }
}

export const tableRepository: TableRepository = new LocalStorageTableRepository();
