import { nanoid } from "nanoid";
import type { AddOn, MenuCategory, MenuGroup, MenuItem, MenuItemVariant, PricingType } from "@/lib/types";
import { readStorage, writeStorage } from "./storage";
import { seedAddOns, seedMenuGroups, seedMenuItems } from "./seed";

const MENU_ITEMS_KEY = "monkey-pos:menu-items";
const ADD_ONS_KEY = "monkey-pos:add-ons";
const MENU_GROUPS_KEY = "monkey-pos:menu-groups";

export interface CreateMenuItemInput {
  category: MenuCategory;
  groupId: string | null;
  name: string;
  description: string;
  pricingType: PricingType;
  basePrice: number | null;
  variants: MenuItemVariant[];
}

export type UpdateMenuItemInput = Partial<CreateMenuItemInput> & { isAvailable?: boolean };

export interface CreateMenuGroupInput {
  category: MenuCategory;
  name: string;
}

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

  listGroups(): Promise<MenuGroup[]>;
  createGroup(input: CreateMenuGroupInput): Promise<MenuGroup>;
  renameGroup(id: string, name: string): Promise<MenuGroup>;
  removeGroup(id: string): Promise<void>;
}

class LocalStorageMenuRepository implements MenuRepository {
  private readItems(): MenuItem[] {
    const items = readStorage(MENU_ITEMS_KEY, seedMenuItems);
    // Normalize records written before groupId/variants existed, so stale localStorage
    // data from earlier sessions doesn't crash consumers expecting these fields.
    return items.map((item) => ({
      ...item,
      groupId: item.groupId ?? null,
      variants: item.variants ?? [],
    }));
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

  private readGroups(): MenuGroup[] {
    return readStorage(MENU_GROUPS_KEY, seedMenuGroups);
  }

  private writeGroups(groups: MenuGroup[]): void {
    writeStorage(MENU_GROUPS_KEY, groups);
  }

  async listMenuItems(): Promise<MenuItem[]> {
    return this.readItems();
  }

  async createMenuItem(input: CreateMenuItemInput): Promise<MenuItem> {
    const items = this.readItems();
    const item: MenuItem = {
      id: `menu_${nanoid(8)}`,
      category: input.category,
      groupId: input.groupId ?? null,
      name: input.name,
      description: input.description,
      pricingType: input.pricingType,
      basePrice: input.pricingType === "FIXED" ? input.basePrice : null,
      variants: input.variants ?? [],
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

  async listGroups(): Promise<MenuGroup[]> {
    return this.readGroups();
  }

  async createGroup(input: CreateMenuGroupInput): Promise<MenuGroup> {
    const groups = this.readGroups();
    const maxSortOrder = groups
      .filter((g) => g.category === input.category)
      .reduce((max, g) => Math.max(max, g.sortOrder), -1);
    const group: MenuGroup = {
      id: `menugroup_${nanoid(8)}`,
      category: input.category,
      name: input.name,
      sortOrder: maxSortOrder + 1,
    };
    this.writeGroups([...groups, group]);
    return group;
  }

  async renameGroup(id: string, name: string): Promise<MenuGroup> {
    const groups = this.readGroups();
    let updated: MenuGroup | undefined;
    const next = groups.map((g) => {
      if (g.id !== id) return g;
      updated = { ...g, name };
      return updated;
    });
    if (!updated) throw new Error(`Menu group ${id} not found`);
    this.writeGroups(next);
    return updated;
  }

  async removeGroup(id: string): Promise<void> {
    const items = this.readItems();
    this.writeItems(items.map((item) => (item.groupId === id ? { ...item, groupId: null } : item)));
    this.writeGroups(this.readGroups().filter((g) => g.id !== id));
  }
}

export const menuRepository: MenuRepository = new LocalStorageMenuRepository();
