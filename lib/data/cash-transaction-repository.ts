import { nanoid } from "nanoid";
import type { CashTransaction, CashTransactionCategory, CashDirection, PaymentMethod } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";

const STORAGE_KEY = "monkey-pos:cash-transactions";

export interface CreateCashTransactionInput {
  shiftSessionId: string;
  direction: CashDirection;
  method: PaymentMethod;
  category: CashTransactionCategory;
  amount: number;
  note: string | null;
  relatedOrderId: string | null;
  relatedSupplierId: string | null;
  createdByUserId: string;
}

export interface CashTransactionRepository {
  list(): Promise<CashTransaction[]>;
  listForShift(shiftSessionId: string): Promise<CashTransaction[]>;
  create(input: CreateCashTransactionInput): Promise<CashTransaction>;
}

class LocalStorageCashTransactionRepository implements CashTransactionRepository {
  private read(): CashTransaction[] {
    return readStorage(STORAGE_KEY, [] as CashTransaction[]);
  }

  private write(transactions: CashTransaction[]): void {
    writeStorage(STORAGE_KEY, transactions);
  }

  async list(): Promise<CashTransaction[]> {
    return this.read();
  }

  async listForShift(shiftSessionId: string): Promise<CashTransaction[]> {
    return this.read()
      .filter((t) => t.shiftSessionId === shiftSessionId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async create(input: CreateCashTransactionInput): Promise<CashTransaction> {
    const transactions = this.read();
    const transaction: CashTransaction = {
      id: `cashtxn_${nanoid(8)}`,
      ...input,
      createdAt: new Date().toISOString(),
    };
    this.write([...transactions, transaction]);
    return transaction;
  }
}

export const cashTransactionRepository: CashTransactionRepository = new LocalStorageCashTransactionRepository();
