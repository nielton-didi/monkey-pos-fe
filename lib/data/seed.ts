import type { AddOn, MenuItem, RestaurantTable, User } from "@/lib/types";
import { hashPassword } from "./password";

export const seedUsers: User[] = [
  {
    id: "usr_owner",
    name: "Alex Owner",
    username: "alex.owner",
    email: "owner@monkeypos.dev",
    passwordHash: hashPassword("owner123"),
    role: "OWNER_ADMIN",
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "usr_manager",
    name: "Sam Manager",
    username: "sam.manager",
    email: "manager@monkeypos.dev",
    passwordHash: hashPassword("manager123"),
    role: "MANAGER",
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "usr_cashier_jamie",
    name: "Jamie Cashier",
    username: "jamie",
    email: null,
    passwordHash: hashPassword("jamie123"),
    role: "CASHIER",
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "usr_cashier_riley",
    name: "Riley Cashier",
    username: "riley",
    email: null,
    passwordHash: hashPassword("riley123"),
    role: "CASHIER",
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export const seedTables: RestaurantTable[] = [
  ...Array.from({ length: 6 }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return {
      id: `tbl_TB${n}`,
      code: `TB${n}`,
      name: `TB${n}`,
      type: "DINE_IN" as const,
      status: "VACANT" as const,
      currentOrderId: null,
    };
  }),
  ...Array.from({ length: 2 }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return {
      id: `tbl_TA${n}`,
      code: `TA${n}`,
      name: `TA${n}`,
      type: "TAKEAWAY" as const,
      status: "VACANT" as const,
      currentOrderId: null,
    };
  }),
];

export const seedMenuItems: MenuItem[] = [
  {
    id: "menu_nasi_goreng",
    category: "FOOD",
    name: "Nasi Goreng",
    description: "Indonesian fried rice with egg and vegetables",
    pricingType: "FIXED",
    basePrice: 25000,
    isAvailable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "menu_mie_goreng",
    category: "FOOD",
    name: "Mie Goreng",
    description: "Indonesian fried noodles",
    pricingType: "FIXED",
    basePrice: 23000,
    isAvailable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "menu_ayam_bakar",
    category: "FOOD",
    name: "Ayam Bakar",
    description: "Grilled chicken, priced per portion size on the day",
    pricingType: "VARIABLE",
    basePrice: null,
    isAvailable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "menu_sate_ayam",
    category: "FOOD",
    name: "Sate Ayam",
    description: "Grilled chicken skewers with peanut sauce",
    pricingType: "FIXED",
    basePrice: 20000,
    isAvailable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "menu_gado_gado",
    category: "FOOD",
    name: "Gado-Gado",
    description: "Vegetable salad with peanut dressing",
    pricingType: "FIXED",
    basePrice: 18000,
    isAvailable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "menu_es_teh_manis",
    category: "BEVERAGE",
    name: "Es Teh Manis",
    description: "Sweet iced tea",
    pricingType: "FIXED",
    basePrice: 5000,
    isAvailable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "menu_es_jeruk",
    category: "BEVERAGE",
    name: "Es Jeruk",
    description: "Iced orange juice",
    pricingType: "FIXED",
    basePrice: 7000,
    isAvailable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "menu_kopi_susu",
    category: "BEVERAGE",
    name: "Kopi Susu",
    description: "Iced milk coffee",
    pricingType: "FIXED",
    basePrice: 12000,
    isAvailable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "menu_air_mineral",
    category: "BEVERAGE",
    name: "Air Mineral",
    description: "Bottled water",
    pricingType: "FIXED",
    basePrice: 5000,
    isAvailable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export const seedAddOns: AddOn[] = [
  { id: "addon_extra_rice", category: "FOOD", name: "Extra Rice", price: 5000, isAvailable: true },
  { id: "addon_extra_egg", category: "FOOD", name: "Extra Egg", price: 4000, isAvailable: true },
  { id: "addon_extra_chicken", category: "FOOD", name: "Extra Chicken", price: 10000, isAvailable: true },
  { id: "addon_extra_shot", category: "BEVERAGE", name: "Extra Shot", price: 5000, isAvailable: true },
  { id: "addon_less_sugar", category: "BEVERAGE", name: "Less Sugar", price: 0, isAvailable: true },
  { id: "addon_extra_ice", category: "BEVERAGE", name: "Extra Ice", price: 0, isAvailable: true },
];
