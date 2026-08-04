import { nanoid } from "nanoid";
import type { Order, Payment, PaymentMethod, PaymentOrderItemAllocation } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";
import { orderRepository } from "./order-repository";
import { shiftRepository } from "./shift-repository";
import { cashTransactionRepository } from "./cash-transaction-repository";

const STORAGE_KEY = "monkey-pos:payments";

export interface CreatePaymentInput {
  orderId: string;
  method: PaymentMethod;
  cashReceived: number | null;
  receivedByUserId: string;
  // Omit to pay every outstanding (non-removed, not-yet-fully-paid) order item —
  // "Pay Whole Amount". A subset here is how Phase 5's split payment will scope
  // a payment to selected lines.
  orderItemIds?: string[];
}

export interface PaymentRepository {
  list(): Promise<Payment[]>;
  listForOrder(orderId: string): Promise<Payment[]>;
  createPayment(input: CreatePaymentInput): Promise<{ payment: Payment; order: Order }>;
}

function round2(amount: number): number {
  return Math.round(amount * 100) / 100;
}

class LocalStoragePaymentRepository implements PaymentRepository {
  private read(): Payment[] {
    return readStorage(STORAGE_KEY, [] as Payment[]);
  }

  private write(payments: Payment[]): void {
    writeStorage(STORAGE_KEY, payments);
  }

  async list(): Promise<Payment[]> {
    return this.read();
  }

  async listForOrder(orderId: string): Promise<Payment[]> {
    return this.read().filter((p) => p.orderId === orderId);
  }

  async createPayment(input: CreatePaymentInput): Promise<{ payment: Payment; order: Order }> {
    const order = await orderRepository.getById(input.orderId);
    if (!order) throw new Error(`Order ${input.orderId} not found`);
    if (order.status !== "OPEN" && order.status !== "PARTIALLY_PAID") {
      throw new Error(`Order ${input.orderId} is not open for payment`);
    }

    const targetItems = order.items.filter(
      (item) =>
        !item.removedAt &&
        item.paidAmount < item.lineTotal &&
        (!input.orderItemIds || input.orderItemIds.includes(item.id))
    );
    if (targetItems.length === 0) throw new Error("Nothing outstanding to pay");

    const amount = round2(targetItems.reduce((sum, item) => sum + (item.lineTotal - item.paidAmount), 0));

    if (input.method === "CASH") {
      if (input.cashReceived == null || input.cashReceived < amount) {
        throw new Error("Cash received must cover the amount due");
      }
    }
    const changeGiven = input.method === "CASH" ? round2((input.cashReceived as number) - amount) : null;

    const paymentId = `pay_${nanoid(8)}`;
    const allocations: PaymentOrderItemAllocation[] = targetItems.map((item) => ({
      id: `payalloc_${nanoid(8)}`,
      paymentId,
      orderItemId: item.id,
      amountApplied: round2(item.lineTotal - item.paidAmount),
    }));

    const payment: Payment = {
      id: paymentId,
      orderId: input.orderId,
      method: input.method,
      amount,
      cashReceived: input.method === "CASH" ? input.cashReceived : null,
      changeGiven,
      receivedByUserId: input.receivedByUserId,
      paidAt: new Date().toISOString(),
      allocations,
    };

    const payments = this.read();
    this.write([...payments, payment]);

    const updatedOrder = await orderRepository.applyPayment(
      input.orderId,
      allocations.map((a) => ({ orderItemId: a.orderItemId, amountApplied: a.amountApplied }))
    );

    const shift = await shiftRepository.getOrCreateCurrent(input.receivedByUserId);
    await cashTransactionRepository.create({
      shiftSessionId: shift.id,
      direction: "IN",
      method: input.method,
      category: "ORDER_PAYMENT",
      amount,
      note: null,
      relatedOrderId: input.orderId,
      relatedSupplierId: null,
      createdByUserId: input.receivedByUserId,
    });

    return { payment, order: updatedOrder };
  }
}

export const paymentRepository: PaymentRepository = new LocalStoragePaymentRepository();
