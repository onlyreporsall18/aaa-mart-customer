"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const FREE_DELIVERY_THRESHOLD = 299;
export const STANDARD_DELIVERY_FEE = 20;
export const STANDARD_HANDLING_FEE = 4;

export interface CartItem {
  /** Composite key: `${productId}::${packLabel}` */
  id: string;
  productId: string;
  variantId: string | null;
  name: string;
  name_te: string | null;
  image_url: string | null;
  packLabel: string;
  price: number;
  mrp: number;
  quantity: number;
}

export interface AddCartItemInput {
  productId: string;
  variantId?: string | null;
  name: string;
  name_te?: string | null;
  image_url?: string | null;
  packLabel: string;
  price: number;
  mrp?: number | null;
  quantity?: number;
}

interface CartStoreState {
  items: CartItem[];
  _hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  addItem: (input: AddCartItemInput) => void;
  incrementItem: (cartItemId: string) => void;
  decrementItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
}

export function buildCartItemId(productId: string, packLabel: string): string {
  return `${productId}::${packLabel.trim()}`;
}

export const useCartStore = create<CartStoreState>()(
  persist(
    (set) => ({
      items: [],
      _hasHydrated: false,

      setHasHydrated: (hydrated) => set({ _hasHydrated: hydrated }),

      addItem: (input) =>
        set((state) => {
          const id = buildCartItemId(input.productId, input.packLabel);
          const qtyToAdd = Math.max(1, input.quantity ?? 1);
          const safePrice = Number(input.price) || 0;
          const safeMrp =
            input.mrp && input.mrp >= safePrice ? Number(input.mrp) : safePrice;

          const existingIndex = state.items.findIndex((item) => item.id === id);

          if (existingIndex > -1) {
            const updated = [...state.items];
            const current = updated[existingIndex];
            updated[existingIndex] = {
              ...current,
              price: safePrice,
              mrp: safeMrp,
              quantity: current.quantity + qtyToAdd,
            };
            return { items: updated };
          }

          const newItem: CartItem = {
            id,
            productId: input.productId,
            variantId: input.variantId ?? null,
            name: input.name,
            name_te: input.name_te ?? null,
            image_url: input.image_url ?? null,
            packLabel: input.packLabel.trim(),
            price: safePrice,
            mrp: safeMrp,
            quantity: qtyToAdd,
          };

          return { items: [...state.items, newItem] };
        }),

      incrementItem: (cartItemId) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === cartItemId
              ? { ...item, quantity: item.quantity + 1 }
              : item
          ),
        })),

      decrementItem: (cartItemId) =>
        set((state) => ({
          items: state.items
            .map((item) =>
              item.id === cartItemId
                ? { ...item, quantity: item.quantity - 1 }
                : item
            )
            .filter((item) => item.quantity > 0),
        })),

      updateQuantity: (cartItemId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter((item) => item.id !== cartItemId),
            };
          }
          return {
            items: state.items.map((item) =>
              item.id === cartItemId ? { ...item, quantity } : item
            ),
          };
        }),

      removeItem: (cartItemId) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== cartItemId),
        })),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "aaa-mart-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

/**
 * Pure helper to derive cart totals consistently across Navbar, Cart, and Checkout.
 */
export function computeCartTotals(items: CartItem[]) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const itemTotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const mrpTotal = items.reduce(
    (sum, item) => sum + Math.max(item.mrp, item.price) * item.quantity,
    0
  );
  const totalSavings = Math.max(0, mrpTotal - itemTotal);
  const deliveryFee =
    itemTotal === 0 || itemTotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_FEE;
  const handlingFee = itemTotal === 0 ? 0 : STANDARD_HANDLING_FEE;
  const amountToFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - itemTotal
  );
  const toPay = itemTotal + deliveryFee + handlingFee;

  return {
    itemCount,
    itemTotal,
    mrpTotal,
    totalSavings,
    deliveryFee,
    handlingFee,
    amountToFreeDelivery,
    toPay,
  };
}
