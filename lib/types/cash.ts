import type { PaymentMethod } from "./payment";

export type ShiftStatus = "OPEN" | "CLOSED";

export interface ShiftSession {
  id: string;
  openedByUserId: string;
  openedAt: string;
  openingCashAmount: number;
  closedByUserId: string | null;
  closedAt: string | null;
  closingCashAmount: number | null;
  expectedCashAmount: number | null;
  status: ShiftStatus;
}

export type CashDirection = "IN" | "OUT";
export type CashTransactionCategory =
  | "ORDER_PAYMENT"
  | "SUPPLIER_PAYMENT"
  | "MISC_EXPENSE"
  | "ADJUSTMENT"
  | "OPENING_FLOAT";

export interface CashTransaction {
  id: string;
  shiftSessionId: string;
  direction: CashDirection;
  method: PaymentMethod;
  category: CashTransactionCategory;
  amount: number;
  note: string | null;
  relatedOrderId: string | null;
  relatedSupplierId: string | null;
  createdByUserId: string;
  createdAt: string;
}
