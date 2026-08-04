import { nanoid } from "nanoid";
import type { ShiftSession } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";
import { cashTransactionRepository } from "./cash-transaction-repository";

const STORAGE_KEY = "monkey-pos:shift-sessions";

function round2(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export interface ShiftRepository {
  list(): Promise<ShiftSession[]>;
  getCurrent(): Promise<ShiftSession | null>;
  // Phase 4 needed a real shiftSessionId to attach CashTransactions to before
  // the open/close shift UI (Phase 6) existed — this silently opens an
  // implicit shift (RM 0 float) the first time it's needed. Now that open()
  // is a real thing, this just delegates to it so both paths write the same
  // OPENING_FLOAT transaction and stay reconcilable.
  getOrCreateCurrent(userId: string): Promise<ShiftSession>;
  open(userId: string, openingCashAmount: number): Promise<ShiftSession>;
  close(id: string, userId: string, closingCashAmount: number): Promise<ShiftSession>;
}

class LocalStorageShiftRepository implements ShiftRepository {
  private read(): ShiftSession[] {
    return readStorage(STORAGE_KEY, [] as ShiftSession[]);
  }

  private write(sessions: ShiftSession[]): void {
    writeStorage(STORAGE_KEY, sessions);
  }

  async list(): Promise<ShiftSession[]> {
    return [...this.read()].sort((a, b) => b.openedAt.localeCompare(a.openedAt));
  }

  async getCurrent(): Promise<ShiftSession | null> {
    return this.read().find((s) => s.status === "OPEN") ?? null;
  }

  async getOrCreateCurrent(userId: string): Promise<ShiftSession> {
    const current = await this.getCurrent();
    if (current) return current;
    return this.open(userId, 0);
  }

  async open(userId: string, openingCashAmount: number): Promise<ShiftSession> {
    const current = await this.getCurrent();
    if (current) throw new Error("A shift is already open");

    const sessions = this.read();
    const session: ShiftSession = {
      id: `shift_${nanoid(8)}`,
      openedByUserId: userId,
      openedAt: new Date().toISOString(),
      openingCashAmount,
      closedByUserId: null,
      closedAt: null,
      closingCashAmount: null,
      expectedCashAmount: null,
      status: "OPEN",
    };
    this.write([...sessions, session]);

    // Recorded as a transaction (not just the ShiftSession field) so
    // close()'s expected-cash math is a single "sum CashTransactions for
    // the shift" pass, matching how ORDER_PAYMENT transactions work.
    await cashTransactionRepository.create({
      shiftSessionId: session.id,
      direction: "IN",
      method: "CASH",
      category: "OPENING_FLOAT",
      amount: openingCashAmount,
      note: "Opening float",
      relatedOrderId: null,
      relatedSupplierId: null,
      createdByUserId: userId,
    });

    return session;
  }

  async close(id: string, userId: string, closingCashAmount: number): Promise<ShiftSession> {
    const sessions = this.read();
    const target = sessions.find((s) => s.id === id);
    if (!target) throw new Error(`Shift ${id} not found`);
    if (target.status !== "OPEN") throw new Error("Shift is already closed");

    const transactions = await cashTransactionRepository.listForShift(id);
    const expectedCashAmount = round2(
      transactions
        .filter((t) => t.method === "CASH")
        .reduce((sum, t) => sum + (t.direction === "IN" ? t.amount : -t.amount), 0)
    );

    let updated: ShiftSession | undefined;
    const next = sessions.map((s) => {
      if (s.id !== id) return s;
      updated = {
        ...s,
        status: "CLOSED" as const,
        closedByUserId: userId,
        closedAt: new Date().toISOString(),
        closingCashAmount,
        expectedCashAmount,
      };
      return updated;
    });
    this.write(next);
    return updated as ShiftSession;
  }
}

export const shiftRepository: ShiftRepository = new LocalStorageShiftRepository();
