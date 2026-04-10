"use client";

import { SessionProvider } from "next-auth/react";
import { OrderAlertBar } from "@/components/OrderAlertBar";
import { CartProvider } from "@/context/CartContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <CartProvider>
        <OrderAlertBar />
        {children}
      </CartProvider>
    </SessionProvider>
  );
}
