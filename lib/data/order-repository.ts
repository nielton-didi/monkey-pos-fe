import { nanoid } from "nanoid";
import type { Order, OrderItem, OrderItemAddOn } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";
import { tableRepository } from "./table-repository";

const STORAGE_KEY = "monkey-pos:orders";

export interface AddOrderItemInput {
  menuItemId: string;
  nameSnapshot: string;
  variantId: string | null;
  variantNameSnapshot: string | null;
  unitPriceSnapshot: number;
  quantity: number;
  addOns: { addOnId: string; nameSnapshot: string; priceSnapshot: number }[];
}

export interface CreateOrderInput {
  tableId: string;
  createdByUserId: string;
  items: AddOrderItemInput[];
}

export interface RemoveOrderItemInput {
  removedReason: string;
  removedByUserId: string;
}

export interface CancelOrderInput {
  cancelledReason: string;
  cancelledByUserId: string;
}

export interface ApplyPaymentAllocation {
  orderItemId: string;
  amountApplied: number;
}

export interface UpdateOrderItemInput {
  variantId: string | null;
  variantNameSnapshot: string | null;
  unitPriceSnapshot: number;
  quantity: number;
  addOns: { addOnId: string; nameSnapshot: string; priceSnapshot: number }[];
}

export interface OrderRepository {
  list(): Promise<Order[]>;
  getById(id: string): Promise<Order | undefined>;
  getActiveByTableId(tableId: string): Promise<Order | undefined>;
  createOrder(input: CreateOrderInput): Promise<Order>;
  addItems(orderId: string, items: AddOrderItemInput[]): Promise<Order>;
  removeItem(orderId: string, itemId: string, input: RemoveOrderItemInput): Promise<Order>;
  updateItem(orderId: string, itemId: string, input: UpdateOrderItemInput): Promise<Order>;
  cancelOrder(orderId: string, input: CancelOrderInput): Promise<Order>;
  applyPayment(orderId: string, allocations: ApplyPaymentAllocation[]): Promise<Order>;
}

function buildOrderItem(input: AddOrderItemInput, orderId: string): OrderItem {
  const id = `orditm_${nanoid(8)}`;
  const addOns: OrderItemAddOn[] = input.addOns.map((addOn) => ({
    id: `orditmaddon_${nanoid(8)}`,
    orderItemId: id,
    addOnId: addOn.addOnId,
    nameSnapshot: addOn.nameSnapshot,
    priceSnapshot: addOn.priceSnapshot,
  }));
  const lineTotal = computeLineTotal(input.unitPriceSnapshot, addOns, input.quantity);
  return {
    id,
    orderId,
    menuItemId: input.menuItemId,
    nameSnapshot: input.nameSnapshot,
    variantId: input.variantId,
    variantNameSnapshot: input.variantNameSnapshot,
    unitPriceSnapshot: input.unitPriceSnapshot,
    quantity: input.quantity,
    lineTotal,
    paidAmount: 0,
    addOns,
    removedAt: null,
    removedReason: null,
    removedByUserId: null,
  };
}

function computeLineTotal(unitPriceSnapshot: number, addOns: OrderItemAddOn[], quantity: number): number {
  const addOnsTotal = addOns.reduce((sum, addOn) => sum + addOn.priceSnapshot, 0);
  return Math.round((unitPriceSnapshot + addOnsTotal) * quantity * 100) / 100;
}

function computeOrderTotal(items: OrderItem[]): number {
  return Math.round(items.filter((item) => !item.removedAt).reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;
}

class LocalStorageOrderRepository implements OrderRepository {
  private read(): Order[] {
    return readStorage(STORAGE_KEY, [] as Order[]);
  }

  private write(orders: Order[]): void {
    writeStorage(STORAGE_KEY, orders);
  }

  async list(): Promise<Order[]> {
    return this.read();
  }

  async getById(id: string): Promise<Order | undefined> {
    return this.read().find((order) => order.id === id);
  }

  async getActiveByTableId(tableId: string): Promise<Order | undefined> {
    return this.read().find(
      (order) => order.tableId === tableId && (order.status === "OPEN" || order.status === "PARTIALLY_PAID")
    );
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const table = await tableRepository.list().then((tables) => tables.find((t) => t.id === input.tableId));
    if (!table) throw new Error(`Table ${input.tableId} not found`);
    if (table.status === "OCCUPIED") throw new Error(`Table ${table.name} is already occupied`);

    const orders = this.read();
    const orderId = `ord_${nanoid(8)}`;
    const items = input.items.map((item) => buildOrderItem(item, orderId));
    const order: Order = {
      id: orderId,
      tableId: input.tableId,
      status: "OPEN",
      openedAt: new Date().toISOString(),
      closedAt: null,
      createdByUserId: input.createdByUserId,
      totalAmount: computeOrderTotal(items),
      items,
      cancelledReason: null,
      cancelledByUserId: null,
    };
    this.write([...orders, order]);
    await tableRepository.setStatus(input.tableId, "OCCUPIED", order.id);
    return order;
  }

  async addItems(orderId: string, items: AddOrderItemInput[]): Promise<Order> {
    const orders = this.read();
    let updated: Order | undefined;
    const next = orders.map((order) => {
      if (order.id !== orderId) return order;
      const newItems = items.map((item) => buildOrderItem(item, orderId));
      const mergedItems = [...order.items, ...newItems];
      updated = { ...order, items: mergedItems, totalAmount: computeOrderTotal(mergedItems) };
      return updated;
    });
    if (!updated) throw new Error(`Order ${orderId} not found`);
    this.write(next);
    return updated;
  }

  async removeItem(orderId: string, itemId: string, input: RemoveOrderItemInput): Promise<Order> {
    const orders = this.read();
    let updated: Order | undefined;
    const next = orders.map((order) => {
      if (order.id !== orderId) return order;
      let foundItem = false;
      const items = order.items.map((item) => {
        if (item.id !== itemId) return item;
        if (item.removedAt) throw new Error(`Order item ${itemId} is already removed`);
        if (item.paidAmount > 0) throw new Error(`Order item ${itemId} has already been paid for and can't be removed`);
        foundItem = true;
        return {
          ...item,
          removedAt: new Date().toISOString(),
          removedReason: input.removedReason,
          removedByUserId: input.removedByUserId,
        };
      });
      if (!foundItem) throw new Error(`Order item ${itemId} not found`);
      updated = { ...order, items, totalAmount: computeOrderTotal(items) };
      return updated;
    });
    if (!updated) throw new Error(`Order ${orderId} not found`);
    this.write(next);
    return updated;
  }

  async updateItem(orderId: string, itemId: string, input: UpdateOrderItemInput): Promise<Order> {
    const orders = this.read();
    let updated: Order | undefined;
    const next = orders.map((order) => {
      if (order.id !== orderId) return order;
      let foundItem = false;
      const items = order.items.map((item) => {
        if (item.id !== itemId) return item;
        if (item.removedAt) throw new Error(`Order item ${itemId} has been removed`);
        if (item.paidAmount > 0) throw new Error(`Order item ${itemId} has already been paid for and can't be edited`);
        foundItem = true;
        const addOns: OrderItemAddOn[] = input.addOns.map((addOn) => ({
          id: `orditmaddon_${nanoid(8)}`,
          orderItemId: item.id,
          addOnId: addOn.addOnId,
          nameSnapshot: addOn.nameSnapshot,
          priceSnapshot: addOn.priceSnapshot,
        }));
        return {
          ...item,
          variantId: input.variantId,
          variantNameSnapshot: input.variantNameSnapshot,
          unitPriceSnapshot: input.unitPriceSnapshot,
          quantity: input.quantity,
          addOns,
          lineTotal: computeLineTotal(input.unitPriceSnapshot, addOns, input.quantity),
        };
      });
      if (!foundItem) throw new Error(`Order item ${itemId} not found`);
      updated = { ...order, items, totalAmount: computeOrderTotal(items) };
      return updated;
    });
    if (!updated) throw new Error(`Order ${orderId} not found`);
    this.write(next);
    return updated;
  }

  async cancelOrder(orderId: string, input: CancelOrderInput): Promise<Order> {
    const orders = this.read();
    let updated: Order | undefined;
    const next = orders.map((order) => {
      if (order.id !== orderId) return order;
      if (order.status !== "OPEN") throw new Error(`Order ${orderId} is not open`);
      updated = {
        ...order,
        status: "CANCELLED",
        closedAt: new Date().toISOString(),
        cancelledReason: input.cancelledReason,
        cancelledByUserId: input.cancelledByUserId,
      };
      return updated;
    });
    if (!updated) throw new Error(`Order ${orderId} not found`);
    this.write(next);
    await tableRepository.setStatus(updated.tableId, "VACANT", null);
    return updated;
  }

  async applyPayment(orderId: string, allocations: ApplyPaymentAllocation[]): Promise<Order> {
    const orders = this.read();
    let updated: Order | undefined;
    const next = orders.map((order) => {
      if (order.id !== orderId) return order;
      if (order.status !== "OPEN" && order.status !== "PARTIALLY_PAID") {
        throw new Error(`Order ${orderId} is not open for payment`);
      }
      const items = order.items.map((item) => {
        const allocation = allocations.find((a) => a.orderItemId === item.id);
        if (!allocation) return item;
        if (item.removedAt) throw new Error(`Order item ${item.id} has been removed`);
        return { ...item, paidAmount: Math.round((item.paidAmount + allocation.amountApplied) * 100) / 100 };
      });
      const fullySettled = items.filter((item) => !item.removedAt).every((item) => item.paidAmount >= item.lineTotal);
      updated = {
        ...order,
        items,
        status: fullySettled ? "PAID_CLOSED" : "PARTIALLY_PAID",
        closedAt: fullySettled ? new Date().toISOString() : order.closedAt,
      };
      return updated;
    });
    if (!updated) throw new Error(`Order ${orderId} not found`);
    this.write(next);
    if (updated.status === "PAID_CLOSED") {
      await tableRepository.setStatus(updated.tableId, "VACANT", null);
    }
    return updated;
  }
}

export const orderRepository: OrderRepository = new LocalStorageOrderRepository();
