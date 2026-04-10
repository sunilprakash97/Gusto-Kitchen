"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";

export function CartNavLink() {
  const { itemCount } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Link
      href="/cart"
      className="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-amber-50 hover:text-amber-900"
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="9" cy="19" r="1.5" />
        <circle cx="17" cy="19" r="1.5" />
        <path d="M3 5h2l2.2 10.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.5L21 8H7.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Cart</span>
      {mounted ? (
        <span
          className={
            itemCount > 0
              ? "min-w-[1.75rem] rounded-full bg-gradient-to-br from-amber-600 to-orange-700 px-2 py-0.5 text-center text-[11px] font-bold tabular-nums text-white shadow-sm shadow-amber-900/20 sm:text-xs"
              : "min-w-[1.75rem] rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-center text-[11px] font-semibold tabular-nums text-stone-500 sm:text-xs"
          }
          aria-label={itemCount > 0 ? `${itemCount} items in cart` : "Cart is empty"}
        >
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      ) : null}
    </Link>
  );
}
