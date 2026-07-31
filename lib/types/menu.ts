export type MenuCategory = "FOOD" | "BEVERAGE";
export type PricingType = "FIXED" | "VARIABLE";

export interface MenuGroup {
  id: string;
  category: MenuCategory;
  name: string;
  sortOrder: number;
}

export interface MenuItemVariant {
  id: string;
  name: string;
  priceDelta: number;
}

export interface MenuItem {
  id: string;
  category: MenuCategory;
  groupId: string | null;
  name: string;
  description: string;
  pricingType: PricingType;
  basePrice: number | null;
  variants: MenuItemVariant[];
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
