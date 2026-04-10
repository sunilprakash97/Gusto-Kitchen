"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { fetchVenueStatus, type VenuePublicStatus } from "@/lib/api";
import { isOnlineOrderingAllowedNow } from "@/lib/restaurantHours";

export default function CartPage() {
  const router = useRouter();
  const { lines, hydrated, totalCents, setQuantity, removeLine } = useCart();
  const [venue, setVenue] = useState<VenuePublicStatus | null>(null);

  useEffect(() => {
    fetchVenueStatus()
      .then(setVenue)
      .catch(() => setVenue(null));
  }, []);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="h-10 w-32 animate-pulse rounded-lg bg-stone-200/80" />
        <div className="mt-8 h-48 animate-pulse rounded-2xl bg-stone-200/50" />
      </div>
    );
  }

  const totalUsd = (totalCents / 100).toFixed(2);
  const ordersAllowed = venue ? isOnlineOrderingAllowedNow(venue) : null;
  const canCheckout =
    lines.length > 0 && totalCents >= 50 && (ordersAllowed === null || ordersAllowed === true);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800/80">Almost yours</p>
      <h1 className="mt-2 text-balance font-serif text-3xl font-semibold text-stone-900 sm:text-4xl md:text-5xl">
        What&apos;s coming with you
      </h1>
      <p className="mt-4 max-w-xl text-pretty text-stone-600">
        Give everything a last look — you&apos;ll sign in at checkout for a quick, secure finish.
      </p>

      {lines.length === 0 ? (
        <div className="mt-12 flex flex-col items-center rounded-3xl border border-dashed border-stone-300 bg-white/80 px-8 py-16 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100/80 text-3xl" aria-hidden>
            🛒
          </div>
          <p className="mt-6 font-serif text-xl font-semibold text-stone-900">Room for more</p>
          <p className="mt-2 max-w-sm text-pretty text-stone-600">
            The board is full of trouble worth getting into — start with something that makes you hungry.
          </p>
          <Link
            href="/menu"
            className="mt-8 inline-flex rounded-full bg-gradient-to-br from-stone-900 to-stone-800 px-8 py-3.5 text-sm font-bold text-white shadow-lg transition hover:from-stone-800 hover:to-stone-700"
          >
            Explore the menu
          </Link>
        </div>
      ) : (
        <div className="mt-10 lg:grid lg:grid-cols-[1fr_340px] lg:items-start lg:gap-10">
          <ul className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-1 shadow-sm sm:p-2">
            {lines.map(({ item, quantity }) => (
              <li
                key={item.id}
                className="flex flex-col gap-4 rounded-xl bg-stone-50/50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-lg font-semibold text-stone-900">{item.name}</p>
                  <p className="mt-0.5 text-sm text-stone-500">${item.price.toFixed(2)} each</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <div className="flex items-center overflow-hidden rounded-full border border-stone-200 bg-white shadow-sm">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      className="px-3 py-2 text-lg text-stone-700 transition hover:bg-stone-50"
                      onClick={() => setQuantity(item.id, quantity - 1)}
                    >
                      −
                    </button>
                    <span className="min-w-[2.5rem] border-x border-stone-200 py-2 text-center text-sm font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      className="px-3 py-2 text-lg text-stone-700 transition hover:bg-stone-50"
                      onClick={() => setQuantity(item.id, quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <span className="min-w-[4.5rem] text-right text-base font-semibold tabular-nums text-stone-900">
                    ${(item.price * quantity).toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeLine(item.id)}
                    className="text-sm font-medium text-red-700 underline-offset-2 hover:text-red-900 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-8 space-y-4 lg:sticky lg:top-24 lg:mt-0">
            <div className="rounded-2xl border border-stone-200/90 bg-gradient-to-b from-white to-stone-50/90 p-6 shadow-md">
              <h2 className="font-serif text-xl font-semibold text-stone-900">Summary</h2>
              <div className="mt-4 flex items-baseline justify-between border-b border-stone-200/80 pb-4">
                <span className="text-stone-600">Subtotal</span>
                <span className="font-serif text-2xl font-semibold tabular-nums text-stone-900">${totalUsd}</span>
              </div>
              {totalCents > 0 && totalCents < 50 && (
                <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950">
                  Minimum order is <span className="font-semibold">$0.50</span>. Add a little more to continue.
                </p>
              )}
              {ordersAllowed === false && (
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
                  Online ordering isn&apos;t available right now. Please try again later or visit us in person.
                </p>
              )}
              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  disabled={!canCheckout}
                  onClick={() => router.push("/pay")}
                  className="w-full rounded-full bg-gradient-to-br from-stone-900 to-stone-800 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:from-stone-800 hover:to-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Checkout
                </button>
                <Link
                  href="/menu"
                  className="w-full rounded-full border-2 border-stone-300 bg-white py-3.5 text-center text-sm font-semibold text-stone-800 transition hover:border-amber-300"
                >
                  Add more items
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
