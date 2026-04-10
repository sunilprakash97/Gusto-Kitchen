"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { fetchStaffCustomers, type StaffCustomerSummary } from "@/lib/api";

export default function StaffCustomersPage() {
  const { data: session, status } = useSession();
  const email = session?.user?.email ?? "";
  const [custQ, setCustQ] = useState("");
  const custQDebounced = useDebouncedValue(custQ, 400);
  const [custSort, setCustSort] = useState<"email" | "spentDesc" | "spentAsc" | "ordersDesc" | "ordersAsc">("email");
  const [rows, setRows] = useState<StaffCustomerSummary[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!email) return;
    let cancelled = false;
    setErr(null);
    setLoading(true);
    fetchStaffCustomers({ q: custQDebounced.trim() || undefined, sort: custSort })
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
  }, [email, custQDebounced, custSort]);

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
          eyebrow="Customers"
          title="Users"
          description="Everyone who has placed at least one order. Spend totals exclude abandoned carts (PENDING_PAYMENT and below)."
        />
      </div>
      {err && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{err}</p>
      )}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-stone-50/50 p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="min-w-0 w-full flex-1 text-xs font-semibold uppercase tracking-wide text-stone-500 sm:min-w-[12rem]">
          Search (email or name)
          <input
            value={custQ}
            onChange={(e) => setCustQ(e.target.value)}
            placeholder="Filter…"
            className="mt-1 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Sort
          <select
            value={custSort}
            onChange={(e) =>
              setCustSort(e.target.value as "email" | "spentDesc" | "spentAsc" | "ordersDesc" | "ordersAsc")
            }
            className="mt-1 block w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 sm:w-48"
          >
            <option value="email">Email A–Z</option>
            <option value="spentDesc">Spend high → low</option>
            <option value="spentAsc">Spend low → high</option>
            <option value="ordersDesc">Order count high → low</option>
            <option value="ordersAsc">Order count low → high</option>
          </select>
        </label>
      </div>
      <p className="mb-4 text-sm text-stone-600">{loading ? "Loading…" : rows ? `${rows.length} customer(s)` : "—"}</p>
      {!rows ? (
        <p className="text-stone-500">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-stone-500">No customers match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Display name</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Paid total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((c) => (
                <tr key={c.email} className="hover:bg-stone-50/80">
                  <td className="max-w-[10rem] break-all px-4 py-3 font-mono text-xs text-stone-800 sm:max-w-[14rem] md:max-w-none">
                    {c.email}
                  </td>
                  <td className="px-4 py-3 text-stone-700">{c.displayName || "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.orderCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium text-stone-900">
                    ${(c.totalSpentCents / 100).toFixed(2)}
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
