import { create } from "zustand";

export interface ConfiguredOrderLine {
  menuItemId: string;
  nameSnapshot: string;
  variantId: string | null;
  variantNameSnapshot: string | null;
  unitPriceSnapshot: number;
  quantity: number;
  addOns: { addOnId: string; nameSnapshot: string; priceSnapshot: number }[];
  lineTotal: number;
}

export interface DraftOrderItem extends ConfiguredOrderLine {
  draftId: string;
}

interface OrderDraftState {
  cartItems: DraftOrderItem[];
  addCartItem: (item: DraftOrderItem) => void;
  updateCartItem: (draftId: string, line: ConfiguredOrderLine) => void;
  removeCartItem: (draftId: string) => void;
  clearCart: () => void;
}

// Cart items are ephemeral, in-memory state for the order currently being
// composed — not tied to a specific table until the order is actually
// created, so switching which table this draft targets (see the order page's
// table switcher) never touches this store. Only an explicit Submit or
// Cancel/Close clears it (see app/(app)/tables/[tableId]/page.tsx and
// app/(app)/tables/page.tsx's mount-time reset, which guards against a
// leftover draft from an abandoned session leaking into an unrelated one).
export const useOrderDraftStore = create<OrderDraftState>((set) => ({
  cartItems: [],
  addCartItem: (item) => set((state) => ({ cartItems: [...state.cartItems, item] })),
  updateCartItem: (draftId, line) =>
    set((state) => ({
      cartItems: state.cartItems.map((item) => (item.draftId === draftId ? { ...line, draftId } : item)),
    })),
  removeCartItem: (draftId) =>
    set((state) => ({ cartItems: state.cartItems.filter((item) => item.draftId !== draftId) })),
  clearCart: () => set({ cartItems: [] }),
}));
