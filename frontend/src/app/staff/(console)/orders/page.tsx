"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { endOfDayUtc, startOfDayUtc } from "@/lib/staff-dates";
import { STAFF_ORDER_STATUS_OPTIONS } from "@/lib/staff-order-statuses";
import { fetchStaffOrders, type StaffOrderSummary, type StaffOrdersQuery } from "@/lib/api";

export default function StaffOrdersPage() {
  const { data: session, status } = useSession();
  const email = session?.user?.email ?? "";
  const [orderStatus, setOrderStatus] = useState("ALL");
  const [orderQ, setOrderQ] = useState("");
  const orderQDebounced = useDebouncedValue(orderQ, 400);
  const [orderFrom, setOrderFrom] = useState("");
  const [orderTo, setOrderTo] = useState("");
  const [orderSort, setOrderSort] = useState<StaffOrdersQuery["sort"]>("newest");
  const [rows, setRows] = useState<StaffOrderSummary[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!email) return;
    let cancelled = false;
    setErr(null);
    setLoading(true);
    const query: StaffOrdersQuery = {
      status: orderStatus,
      q: orderQDebounced.trim() || undefined,
      sort: orderSort,
    };
    if (orderFrom) query.from = startOfDayUtc(orderFrom);
    if (orderTo) query.to = endOfDayUtc(orderTo);
    fetchStaffOrders(query)
      .then((list) => {
        if (!cancelled) setRows(list);
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : "Could not load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [email, orderStatus, orderQDebounced, orderFrom, orderTo, orderSort]);

  if (status === "loading") {
    return (
      <div className="flex min-h-[30vh] items-center justify-center rounded-2xl border border-stone-200 bg-white">
        <p className="text-sm text-stone-600">Loading…</p>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6">
        <StaffPageHeader
          eyebrow="Fulfillment"
          title="Orders"
          description="Filter and sort every order. Open History on a row for line items, address, and full status timeline."
        />
      </div>
      {err && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{err}</p>
      )}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-stone-50/50 p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Status
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            className="mt-1 block w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 sm:w-44"
          >
            {STAFF_ORDER_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === "ALL" ? "All statuses" : s}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 flex-1 text-xs font-semibold uppercase tracking-wide text-stone-500 sm:min-w-[12rem]">
          Search
          <input
            value={orderQ}
            onChange={(e) => setOrderQ(e.target.value)}
            placeholder="Id, email, or name…"
            className="mt-1 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          From
          <input
            type="date"
            value={orderFrom}
            onChange={(e) => setOrderFrom(e.target.value)}
            className="mt-1 block w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 sm:w-auto"
          />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          To
          <input
            type="date"
            value={orderTo}
            onChange={(e) => setOrderTo(e.target.value)}
            className="mt-1 block w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 sm:w-auto"
          />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Sort
          <select
            value={orderSort}
            onChange={(e) => setOrderSort(e.target.value as StaffOrdersQuery["sort"])}
            className="mt-1 block w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 sm:w-44"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="amountHigh">Amount high → low</option>
            <option value="amountLow">Amount low → high</option>
          </select>
        </label>
      </div>
      <p className="mb-4 text-sm text-stone-600">{loading ? "Loading…" : rows ? `${rows.length} order(s)` : "—"}</p>
      {!rows ? (
        <p className="text-stone-500">Loading orders…</p>
      ) : rows.length === 0 ? (
        <p className="text-stone-500">No orders match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Order id</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-stone-50/80">
                  <td className="whitespace-nowrap px-4 py-3 text-stone-600">
                    {new Date(o.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-stone-900">{o.customerName || "—"}</div>
                    <div className="max-w-[12rem] break-all font-mono text-xs text-stone-500 sm:max-w-xs">
                      {o.customerEmail}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-xs text-stone-800">
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium text-stone-900">
                    ${(o.amountCents / 100).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/staff/orders/${encodeURIComponent(o.id)}`} className="text-sm font-semibold text-amber-800 hover:underline">
                      History
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
