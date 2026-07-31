export type MenuCategory = "FOOD" | "BEVERAGE";
export type PricingType = "FIXED" | "VARIABLE";

export interface MenuItem {
  id: string;
  category: MenuCategory;
  name: string;
  description: string;
  pricingType: PricingType;
  basePrice: number | null;
  isAvailable: boolean;
  createdAt: string;
}

export interface AddOn {
  id: string;
  category: MenuCategory;
  name: string;
  price: number;
  isAvailable: boolean;
}
