import { nanoid } from "nanoid";
import type { AddOn, MenuCategory, MenuItem, PricingType } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";
import { seedAddOns, seedMenuItems } from "./seed";

const MENU_ITEMS_KEY = "monkey-pos:menu-items";
const ADD_ONS_KEY = "monkey-pos:add-ons";

export interface CreateMenuItemInput {
  category: MenuCategory;
  name: string;
  description: string;
  pricingType: PricingType;
  basePrice: number | null;
}

export type UpdateMenuItemInput = Partial<CreateMenuItemInput> & { isAvailable?: boolean };

export interface CreateAddOnInput {
  category: MenuCategory;
  name: string;
  price: number;
}

export type UpdateAddOnInput = Partial<CreateAddOnInput> & { isAvailable?: boolean };

export interface MenuRepository {
  listMenuItems(): Promise<MenuItem[]>;
  createMenuItem(input: CreateMenuItemInput): Promise<MenuItem>;
  updateMenuItem(id: string, input: UpdateMenuItemInput): Promise<MenuItem>;
  removeMenuItem(id: string): Promise<void>;
  setMenuItemAvailability(id: string, isAvailable: boolean): Promise<MenuItem>;

  listAddOns(): Promise<AddOn[]>;
  createAddOn(input: CreateAddOnInput): Promise<AddOn>;
  updateAddOn(id: string, input: UpdateAddOnInput): Promise<AddOn>;
  removeAddOn(id: string): Promise<void>;
}

class LocalStorageMenuRepository implements MenuRepository {
  private readItems(): MenuItem[] {
    return readStorage(MENU_ITEMS_KEY, seedMenuItems);
  }

  private writeItems(items: MenuItem[]): void {
    writeStorage(MENU_ITEMS_KEY, items);
  }

  private readAddOns(): AddOn[] {
    return readStorage(ADD_ONS_KEY, seedAddOns);
  }

  private writeAddOns(addOns: AddOn[]): void {
    writeStorage(ADD_ONS_KEY, addOns);
  }

  async listMenuItems(): Promise<MenuItem[]> {
    return this.readItems();
  }

  async createMenuItem(input: CreateMenuItemInput): Promise<MenuItem> {
    const items = this.readItems();
    const item: MenuItem = {
      id: `menu_${nanoid(8)}`,
      category: input.category,
      name: input.name,
      description: input.description,
      pricingType: input.pricingType,
      basePrice: input.pricingType === "FIXED" ? input.basePrice : null,
      isAvailable: true,
      createdAt: new Date().toISOString(),
    };
    this.writeItems([...items, item]);
    return item;
  }

  async updateMenuItem(id: string, input: UpdateMenuItemInput): Promise<MenuItem> {
    const items = this.readItems();
    let updated: MenuItem | undefined;
    const next = items.map((item) => {
      if (item.id !== id) return item;
      const merged: MenuItem = { ...item, ...input };
      if (merged.pricingType === "VARIABLE") merged.basePrice = null;
      updated = merged;
      return merged;
    });
    if (!updated) throw new Error(`Menu item ${id} not found`);
    this.writeItems(next);
    return updated;
  }

  async removeMenuItem(id: string): Promise<void> {
    this.writeItems(this.readItems().filter((item) => item.id !== id));
  }

  async setMenuItemAvailability(id: string, isAvailable: boolean): Promise<MenuItem> {
    return this.updateMenuItem(id, { isAvailable });
  }

  async listAddOns(): Promise<AddOn[]> {
    return this.readAddOns();
  }

  async createAddOn(input: CreateAddOnInput): Promise<AddOn> {
    const addOns = this.readAddOns();
    const addOn: AddOn = {
      id: `addon_${nanoid(8)}`,
      category: input.category,
      name: input.name,
      price: input.price,
      isAvailable: true,
    };
    this.writeAddOns([...addOns, addOn]);
    return addOn;
  }

  async updateAddOn(id: string, input: UpdateAddOnInput): Promise<AddOn> {
    const addOns = this.readAddOns();
    let updated: AddOn | undefined;
    const next = addOns.map((addOn) => {
      if (addOn.id !== id) return addOn;
      updated = { ...addOn, ...input };
      return updated;
    });
    if (!updated) throw new Error(`Add-on ${id} not found`);
    this.writeAddOns(next);
    return updated;
  }

  async removeAddOn(id: string): Promise<void> {
    this.writeAddOns(this.readAddOns().filter((addOn) => addOn.id !== id));
  }
}

export const menuRepository: MenuRepository = new LocalStorageMenuRepository();
