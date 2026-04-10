"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { fetchStaffOrderDetail, fetchOrderDetail, type OrderDetail } from "@/lib/api";
import { isStaffSessionUser } from "@/lib/staff-access";

export default function OrderDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : params.id?.[0] ?? "";
  const { data: session, status } = useSession();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const viewerEmail = session?.user?.email ?? "";
  const viewAsStaff = Boolean(session?.user && isStaffSessionUser(session.user));

  useEffect(() => {
    if (!id || !viewerEmail) return;
    let cancelled = false;
    const load = () => {
      const req = viewAsStaff
        ? fetchStaffOrderDetail(id)
        : fetchOrderDetail(id, viewerEmail);
      return req
        .then((o) => {
          if (!cancelled) {
            setOrder(o);
            setErr(null);
          }
        })
        .catch((e: unknown) => {
          if (!cancelled) {
            setOrder(null);
            setErr(e instanceof Error ? e.message : "Could not load this order.");
          }
        });
    };
    void load();
    const iv = setInterval(() => void load(), 6000);
    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, [id, viewerEmail, viewAsStaff]);

  if (status === "loading") {
    return <p className="mx-auto max-w-3xl px-4 py-12 text-stone-500 sm:px-6 sm:py-16">Loading…</p>;
  }

  if (!viewerEmail) {
    return <p className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">Sign in to view this order.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <Link href="/orders" className="text-sm font-semibold text-amber-900 underline-offset-4 hover:underline">
        ← All orders
      </Link>
      <h1 className="mt-4 text-balance font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">Order detail</h1>
      {err && (
        <p className="mt-4 rounded-xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-900">{err}</p>
      )}
      {!order && !err ? (
        <p className="mt-8 text-stone-500">Loading…</p>
      ) : order ? (
        <>
          <p className="mt-2 break-all font-mono text-sm text-stone-500">{order.id}</p>
          <p className="mt-2 text-stone-600">
            Total <span className="font-semibold tabular-nums">${(order.amountCents / 100).toFixed(2)}</span> ·{" "}
            {order.status.replaceAll("_", " ")}
          </p>
          <div className="mt-8 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-md">
            <h2 className="font-serif text-lg font-semibold text-stone-900">Pending steps</h2>
            <ol className="mt-4 space-y-3">
              {order.pendingSteps.map((s) => (
                <li
                  key={s.code}
                  className={`flex items-start gap-3 rounded-lg border px-3 py-2 text-sm ${
                    s.current
                      ? "border-amber-300 bg-amber-50 font-medium text-amber-950"
                      : s.completed
                        ? "border-stone-200 bg-stone-50 text-stone-600 line-through decoration-stone-400"
                        : "border-stone-200 text-stone-500"
                  }`}
                >
                  <span className="mt-0.5">
                    {s.completed ? "✓" : s.current ? "→" : "○"}
                  </span>
                  {s.label}
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-8 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-md">
            <h2 className="font-serif text-lg font-semibold text-stone-900">Status history</h2>
            <ul className="mt-4 space-y-4">
              {order.history.length === 0 ? (
                <li className="text-sm text-stone-500">No events yet.</li>
              ) : (
                order.history.map((h, i) => (
                  <li key={i} className="border-l-2 border-amber-200 pl-4">
                    <p className="text-xs text-stone-500">{new Date(h.at).toLocaleString()}</p>
                    <p className="font-medium text-stone-900">{h.title}</p>
                    <p className="text-sm text-stone-600">{h.detail}</p>
                  </li>
                ))
              )}
            </ul>
          </div>
          <div className="mt-8 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-md">
            <h2 className="font-serif text-lg font-semibold text-stone-900">Items &amp; address</h2>
            <ul className="mt-3 text-sm text-stone-700">
              {order.lineItems.map((l) => (
                <li key={`${l.menuItemId}-${l.name}`}>
                  {l.quantity}× {l.name} — ${(l.unitPrice * l.quantity).toFixed(2)}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-stone-600">
              {order.addressLine1}
              {order.addressLine2 ? `, ${order.addressLine2}` : ""}
              <br />
              {order.city}, {order.region} {order.postalCode}
              <br />
              {order.country}
            </p>
          </div>
        </>
      ) : null}
    </div>
  );
}
