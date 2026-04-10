"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import type { MenuItem } from "@/lib/api";

export const CART_STORAGE_KEY = "gusto-kitchen-cart";

export type CartLine = {
  item: MenuItem;
  quantity: number;
};

function isMenuItemShape(x: unknown): x is MenuItem {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === "number" &&
    Number.isFinite(o.id) &&
    typeof o.name === "string" &&
    typeof o.price === "number" &&
    Number.isFinite(o.price) &&
    typeof o.description === "string" &&
    typeof o.category === "string"
  );
}

function parseStoredCartLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const out: CartLine[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const o = row as Record<string, unknown>;
    const qty = o.quantity;
    if (typeof qty !== "number" || !Number.isFinite(qty)) continue;
    const q = Math.floor(qty);
    if (q < 1) continue;
    if (!isMenuItemShape(o.item)) continue;
    out.push({ item: o.item, quantity: q });
  }
  return out;
}

type CartContextValue = {
  lines: CartLine[];
  hydrated: boolean;
  itemCount: number;
  totalCents: number;
  addItem: (item: MenuItem) => void;
  setQuantity: (itemId: number, quantity: number) => void;
  removeLine: (itemId: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  
  
  useLayoutEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = parseStoredCartLines(JSON.parse(raw));
        if (parsed.length > 0) setLines(parsed);
      }
    } catch {
      
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
    } catch {
      
    }
  }, [lines, hydrated]);

  const addItem = useCallback((item: MenuItem) => {
    const normalized: MenuItem = {
      ...item,
      mealPeriods: item.mealPeriods ?? [],
      chefSpecial: item.chefSpecial ?? false,
    };
    setLines((prev) => {
      const i = prev.findIndex((l) => l.item.id === normalized.id);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], quantity: next[i].quantity + 1 };
        return next;
      }
      return [...prev, { item: normalized, quantity: 1 }];
    });
  }, []);

  const removeLine = useCallback((itemId: number) => {
    setLines((prev) => prev.filter((l) => l.item.id !== itemId));
  }, []);

  const setQuantity = useCallback(
    (itemId: number, quantity: number) => {
      if (quantity < 1) {
        removeLine(itemId);
        return;
      }
      setLines((prev) =>
        prev.map((l) => (l.item.id === itemId ? { ...l, quantity } : l))
      );
    },
    [removeLine]
  );

  const clearCart = useCallback(() => setLines([]), []);

  const { itemCount, totalCents } = useMemo(() => {
    let count = 0;
    let cents = 0;
    for (const l of lines) {
      count += l.quantity;
      cents += Math.round(l.item.price * 100) * l.quantity;
    }
    return { itemCount: count, totalCents: cents };
  }, [lines]);

  const value = useMemo(
    () => ({
      lines,
      hydrated,
      itemCount,
      totalCents,
      addItem,
      setQuantity,
      removeLine,
      clearCart,
    }),
    [lines, hydrated, itemCount, totalCents, addItem, setQuantity, removeLine, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
