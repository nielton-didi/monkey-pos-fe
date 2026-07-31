export type PaymentMethod = "CASH" | "ONLINE";

export interface PaymentOrderItemAllocation {
  id: string;
  paymentId: string;
  orderItemId: string;
  amountApplied: number;
}

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  cashReceived: number | null;
  changeGiven: number | null;
  receivedByUserId: string;
  paidAt: string;
  allocations: PaymentOrderItemAllocation[];
}
