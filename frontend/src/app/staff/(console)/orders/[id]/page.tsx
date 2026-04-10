"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { fetchStaffOrderDetail, type OrderDetail } from "@/lib/api";

export default function StaffOrderDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : params.id?.[0] ?? "";
  const { data: session, status } = useSession();
  const email = session?.user?.email ?? "";
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !email) return;
    setOrder(null);
    setErr(null);
    let cancelled = false;
    fetchStaffOrderDetail(id)
      .then((o) => {
        if (!cancelled) {
          setOrder(o);
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : "Could not load this order.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id, email]);

  if (status === "loading") {
    return (
      <div className="flex min-h-[30vh] items-center justify-center rounded-2xl border border-stone-200 bg-white">
        <p className="text-sm text-stone-600">Loading…</p>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 max-w-3xl space-y-6">
      <Link href="/staff/orders" className="inline-flex text-sm font-semibold text-amber-800 hover:underline">
        ← Back to orders
      </Link>
      <StaffPageHeader
        eyebrow="Order"
        title="Detail and history"
        description="Kitchen timeline, payment steps, line items, and delivery address."
      />
      {err && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{err}</p>
      )}
      {!order ? (
        <p className="text-stone-500">Loading…</p>
      ) : (
        <>
          <p className="break-all font-mono text-sm text-stone-500">{order.id}</p>
          <p className="mt-2 break-words text-sm text-stone-600">
            Customer <span className="break-all font-mono text-xs sm:text-sm">{order.customerEmail}</span>
          </p>
          <p className="mt-2 text-stone-600">
            Total{" "}
            <span className="font-semibold tabular-nums">${(order.amountCents / 100).toFixed(2)}</span> ·{" "}
            {order.status.replaceAll("_", " ")}
          </p>
          <div className="mt-8 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h3 className="font-serif text-lg font-semibold text-stone-900">Pending steps</h3>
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
                  <span className="mt-0.5">{s.completed ? "✓" : s.current ? "→" : "○"}</span>
                  {s.label}
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-8 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h3 className="font-serif text-lg font-semibold text-stone-900">Status history</h3>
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
          <div className="mt-8 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h3 className="font-serif text-lg font-semibold text-stone-900">Items &amp; address</h3>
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
      )}
    </div>
  );
}
