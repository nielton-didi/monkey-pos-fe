export type TableType = "DINE_IN" | "TAKEAWAY";
export type TableStatus = "VACANT" | "OCCUPIED";

export interface RestaurantTable {
  id: string;
  code: string;
  name: string;
  type: TableType;
  status: TableStatus;
  currentOrderId: string | null;
}
