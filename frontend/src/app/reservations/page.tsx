"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { fetchMyReservations, type Reservation } from "@/lib/api";

function formatWhen(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isUpcoming(r: Reservation): boolean {
  const end = new Date(r.seatReleasedAt).getTime();
  return end > Date.now();
}

export default function ReservationsHistoryPage() {
  const { data: session, status } = useSession();
  const [rows, setRows] = useState<Reservation[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const email = session?.user?.email;
    if (!email) return;
    fetchMyReservations(email)
      .then(setRows)
      .catch(() => setErr("We couldn’t load your reservations. Try again in a moment."));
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
        <h1 className="font-serif text-3xl font-semibold text-stone-900">Reservations</h1>
        <p className="mt-4 text-pretty text-stone-600">
          <Link href="/auth/signin" className="font-medium text-amber-900 underline">
            Sign in
          </Link>{" "}
          to see nights we&apos;ve saved for you.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800/80">Your table</p>
      <h1 className="mt-2 text-balance font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">Reservations</h1>
      <p className="mt-3 text-sm text-pretty text-stone-600">
        Another evening in mind?{" "}
        <Link href="/reserve" className="font-medium text-amber-900 underline underline-offset-2">
          Hold a new date
        </Link>
        .
      </p>

      {err && (
        <p className="mt-8 rounded-2xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-900">{err}</p>
      )}

      {!rows ? (
        <div className="mt-10 h-32 animate-pulse rounded-2xl bg-stone-200/50" />
      ) : rows.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-stone-200 bg-white px-5 py-8 text-center text-pretty text-stone-600 shadow-sm">
          No dates on the books yet — the dining room misses you already.{" "}
          <Link href="/reserve" className="font-medium text-amber-900 underline">
            Save a seat
          </Link>
          {" when you're ready."}
        </p>
      ) : (
        <ul className="mt-10 space-y-3">
          {rows.map((r) => {
            const upcoming = isUpcoming(r);
            return (
              <li
                key={r.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm ${
                  upcoming ? "border-amber-200/90" : "border-stone-200/90"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-stone-900">{formatWhen(r.reservationTime)}</p>
                  {upcoming ? (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-950">
                      Upcoming
                    </span>
                  ) : (
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                      Past
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-stone-600">
                  {r.partySize} guests · {r.durationMinutes} min · {r.seatingZone === "OUTDOOR" ? "Outdoor" : "Indoor"}
                </p>
                <p className="mt-1 text-sm text-stone-500">{r.guestName}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
