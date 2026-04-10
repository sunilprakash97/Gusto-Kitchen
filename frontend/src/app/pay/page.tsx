"use client";

import dynamic from "next/dynamic";

const PayCheckout = dynamic(() => import("./PayCheckout").then((m) => m.PayCheckout), {
  ssr: false,
  loading: () => (
    <div
      className="mt-6 h-52 animate-pulse rounded-2xl border border-stone-200 bg-stone-50"
      aria-busy="true"
      aria-label="Loading checkout"
    />
  ),
});

export default function PayPage() {
  return (
    <div className="mx-auto max-w-lg px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:max-w-6xl">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800/80">Almost there</p>
      <h1 className="mt-2 text-balance font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">Checkout</h1>
      <p className="mt-4 leading-relaxed text-stone-600">
        On a wide screen, your order summary sits beside address and payment so you see totals while you
        finish. Use <span className="font-semibold text-stone-800">Edit cart</span> to change items — card
        details stay with our payment partner and never touch our servers.
      </p>
      <div className="mt-10">
        <PayCheckout />
      </div>
    </div>
  );
}
