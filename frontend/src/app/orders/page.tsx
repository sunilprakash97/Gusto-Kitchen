"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { fetchOrders, type OrderSummary } from "@/lib/api";

function statusStyle(status: string): string {
  switch (status) {
    case "COMPLETE":
      return "bg-emerald-100 text-emerald-900 ring-emerald-200/60";
    case "PENDING_PAYMENT":
      return "bg-amber-100 text-amber-950 ring-amber-200/60";
    case "EXPIRED":
      return "bg-stone-200 text-stone-700 ring-stone-300/60";
    case "PAID":
    case "KITCHEN_ACK":
    case "PREPARING":
    case "READY":
      return "bg-sky-100 text-sky-950 ring-sky-200/60";
    default:
      return "bg-stone-100 text-stone-800 ring-stone-200/60";
  }
}

export default function OrdersPage() {
  const { data: session, status } = useSession();
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const email = session?.user?.email;
    if (!email) return;
    fetchOrders(email)
      .then(setOrders)
      .catch(() => setErr("We couldn’t load your orders. Try again in a moment."));
  }, [session?.user?.email]);

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-stone-200/80" />
      </div>
    );
  }

  if (!session?.user?.email) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <h1 className="font-serif text-3xl font-semibold text-stone-900">Orders</h1>
        <p className="mt-4 text-pretty text-stone-600">
          <Link href="/auth/signin" className="font-semibold text-amber-900 underline">
            Sign in
          </Link>{" "}
          to replay the hits — past orders and live fire from the line.
        </p>
      </div>
    );
  }

  const isStaff = Boolean(session.user.isStaff);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800/80">From the pass</p>
      <h1 className="mt-2 text-balance font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">Your orders</h1>
      <p className="mt-4 text-pretty text-stone-600">
        Watch the line move — timers, hand-offs, and that glorious &ldquo;ready&rdquo; ping.
      </p>
      {isStaff && (
        <div className="mt-8 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/80 p-5 text-sm text-amber-950 shadow-sm">
          <p className="font-serif text-base font-semibold">Staff account</p>
          <p className="mt-2 leading-relaxed text-amber-950/90">
            This list only shows orders for{" "}
            <span className="rounded-md bg-white/70 px-1.5 py-0.5 font-mono text-xs">{session.user.email}</span>.
            View every guest order in{" "}
            <Link
              href="/staff/orders"
              className="font-semibold text-amber-900 underline decoration-amber-800/40 underline-offset-2"
            >
              all guest orders
            </Link>
            .
          </p>
        </div>
      )}
      {err && (
        <p className="mt-8 rounded-xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-900">{err}</p>
      )}
      {!orders ? (
        <p className="mt-10 text-stone-500">Loading your orders…</p>
      ) : orders.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white/80 px-6 py-12 text-center shadow-sm">
          <p className="text-stone-600">
            {isStaff
              ? "No personal orders for this email yet."
              : "Carts cry when they're empty — comfort yours from the menu."}
          </p>
          {!isStaff && (
            <Link
              href="/menu"
              className="mt-4 inline-block rounded-full bg-stone-900 px-6 py-2.5 text-sm font-semibold text-white"
            >
              Browse menu
            </Link>
          )}
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          {orders.map((o) => (
            <li
              key={o.id}
              className="flex flex-col gap-4 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm transition hover:border-amber-200/50 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-mono text-xs text-stone-400">…{o.id.slice(-8)}</p>
                <span
                  className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ${statusStyle(o.status)}`}
                >
                  {o.status.replaceAll("_", " ")}
                </span>
                <p className="mt-2 text-sm text-stone-500">{new Date(o.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end">
                <p className="font-serif text-xl font-semibold tabular-nums text-stone-900">
                  ${(o.amountCents / 100).toFixed(2)}
                </p>
                <Link
                  href={`/orders/${encodeURIComponent(o.id)}`}
                  className="text-sm font-semibold text-amber-900 underline-offset-4 hover:underline"
                >
                  View details →
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
