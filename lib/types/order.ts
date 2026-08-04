export type OrderStatus =
  | "DRAFT"
  | "OPEN"
  | "PARTIALLY_PAID"
  | "PAID_CLOSED"
  | "CANCELLED";

export interface OrderItemAddOn {
  id: string;
  orderItemId: string;
  addOnId: string;
  nameSnapshot: string;
  priceSnapshot: number;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  nameSnapshot: string;
  variantId: string | null;
  variantNameSnapshot: string | null;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
  paidAmount: number;
  addOns: OrderItemAddOn[];
  removedAt: string | null;
  removedReason: string | null;
  removedByUserId: string | null;
}

export interface Order {
  id: string;
  tableId: string;
  status: OrderStatus;
  openedAt: string;
  closedAt: string | null;
  createdByUserId: string;
  totalAmount: number;
  items: OrderItem[];
  cancelledReason: string | null;
  cancelledByUserId: string | null;
}
