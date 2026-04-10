"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { fetchStaffReservations, type Reservation } from "@/lib/api";

function formatWhen(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

export default function StaffReservationsPage() {
  const { data: session, status } = useSession();
  const email = session?.user?.email ?? "";
  const [rows, setRows] = useState<Reservation[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!email) return;
    setErr(null);
    try {
      const list = await fetchStaffReservations();
      setRows(list);
    } catch (e: unknown) {
      setRows(null);
      setErr(e instanceof Error ? e.message : "Could not load reservations");
    }
  }, [email]);

  useEffect(() => {
    void load();
  }, [load]);

  if (status === "loading") {
    return (
      <div className="flex min-h-[30vh] items-center justify-center rounded-2xl border border-stone-200 bg-white">
        <p className="text-sm text-stone-600">Loading…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StaffPageHeader
        eyebrow="Front of house"
        title="Reservation history"
        description="Every guest booking saved to the database. Live walk-in simulation is visible on Operations stats."
      />

      {err && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50"
        >
          Refresh
        </button>
      </div>

      {!rows ? (
        <p className="text-sm text-stone-500">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-stone-200 bg-white p-8 text-stone-600 shadow-sm">No saved bookings yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-stone-100 bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Id</th>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Party</th>
                <th className="px-4 py-3">Stay</th>
                <th className="px-4 py-3">Zone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-stone-50/80">
                  <td className="px-4 py-3 font-mono text-stone-600">{r.id}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-stone-700">{formatWhen(r.reservationTime)}</td>
                  <td className="px-4 py-3 font-medium text-stone-900">{r.guestName}</td>
                  <td className="max-w-[200px] truncate px-4 py-3 text-stone-600" title={r.email}>
                    {r.email}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-stone-800">{r.partySize}</td>
                  <td className="px-4 py-3 text-stone-700">{r.durationMinutes} min</td>
                  <td className="px-4 py-3 text-stone-700">{r.seatingZone === "OUTDOOR" ? "Outdoor" : "Indoor"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
