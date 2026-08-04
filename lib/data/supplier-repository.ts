import { nanoid } from "nanoid";
import type { Supplier } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";

const STORAGE_KEY = "monkey-pos:suppliers";

export interface CreateSupplierInput {
  name: string;
  contactInfo: string;
}

export type UpdateSupplierInput = Partial<CreateSupplierInput>;

export interface SupplierRepository {
  list(): Promise<Supplier[]>;
  create(input: CreateSupplierInput): Promise<Supplier>;
  update(id: string, input: UpdateSupplierInput): Promise<Supplier>;
  remove(id: string): Promise<void>;
}

class LocalStorageSupplierRepository implements SupplierRepository {
  private read(): Supplier[] {
    return readStorage(STORAGE_KEY, [] as Supplier[]);
  }

  private write(suppliers: Supplier[]): void {
    writeStorage(STORAGE_KEY, suppliers);
  }

  async list(): Promise<Supplier[]> {
    return this.read();
  }

  async create(input: CreateSupplierInput): Promise<Supplier> {
    const suppliers = this.read();
    const supplier: Supplier = { id: `sup_${nanoid(8)}`, ...input };
    this.write([...suppliers, supplier]);
    return supplier;
  }

  async update(id: string, input: UpdateSupplierInput): Promise<Supplier> {
    const suppliers = this.read();
    let updated: Supplier | undefined;
    const next = suppliers.map((supplier) => {
      if (supplier.id !== id) return supplier;
      updated = { ...supplier, ...input };
      return updated;
    });
    if (!updated) throw new Error(`Supplier ${id} not found`);
    this.write(next);
    return updated;
  }

  async remove(id: string): Promise<void> {
    this.write(this.read().filter((supplier) => supplier.id !== id));
  }
}

export const supplierRepository: SupplierRepository = new LocalStorageSupplierRepository();
