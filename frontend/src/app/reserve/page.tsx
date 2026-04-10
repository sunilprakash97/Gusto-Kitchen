"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { createReservation, fetchVenueStatus, type Reservation, type VenuePublicStatus } from "@/lib/api";
import {
  DEFAULT_SERVICE_CLOSES_AT,
  DEFAULT_SERVICE_OPENS_AT,
  formatHmLocalLabel,
  isGuestFacingOpen,
  nextServiceOpenPhrase,
  normalizeTimeHm,
  parseHmToMinutes,
} from "@/lib/restaurantHours";

const UI_MAX_DAYS_AHEAD = 30;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function startOfLocalDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addLocalDays(base: Date, days: number): Date {
  const x = new Date(base);
  x.setDate(x.getDate() + days);
  return x;
}

function toDateInputValue(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseDateInput(isoDate: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const day = Number(m[3]);
  const d = new Date(y, mo, day);
  if (d.getFullYear() !== y || d.getMonth() !== mo || d.getDate() !== day) return null;
  return startOfLocalDay(d);
}

function nextQuarterHour(from: Date): Date {
  const ms = 15 * 60 * 1000;
  return new Date(Math.ceil((from.getTime() + 1) / ms) * ms);
}

function lastAllowedStartMinutes(lastMealEndM: number, durationMinutes: number): number {
  return lastMealEndM - durationMinutes;
}

function buildTimeOptions(
  durationMinutes: 30 | 60 | 90,
  serviceOpensHm: string,
  serviceClosesHm: string,
): string[] {
  const lastMealEndM = parseHmToMinutes(serviceClosesHm);
  const lastStart = lastAllowedStartMinutes(lastMealEndM, durationMinutes);
  const openM = parseHmToMinutes(serviceOpensHm);
  const out: string[] = [];
  const startStep = Math.ceil(openM / 15) * 15;
  for (let startTotal = startStep; startTotal < 24 * 60; startTotal += 15) {
    if (startTotal > lastStart) continue;
    const h = Math.floor(startTotal / 60);
    const m = startTotal % 60;
    out.push(`${pad2(h)}:${pad2(m)}`);
  }
  return out;
}

function combineLocalReservationIso(dateStr: string, timeHm: string): string {
  return `${dateStr}T${timeHm}:00`;
}

function formatTimeHm(hm: string): string {
  const [hStr, mStr] = hm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hm;
  const d = new Date(2000, 0, 1, h, m);
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function venueBookingMaxDate(today: Date, window: VenuePublicStatus["reservationBookingWindow"] | undefined): Date {
  const t = startOfLocalDay(today);
  switch (window) {
    case "DAY":
      return t;
    case "MONTH":
      return addLocalDays(t, 29);
    case "WEEK":
    default:
      return addLocalDays(t, 6);
  }
}

export default function ReservePage() {
  const { data: session } = useSession();
  const [venue, setVenue] = useState<VenuePublicStatus | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<Reservation | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const today = useMemo(() => startOfLocalDay(new Date()), []);
  const maxByUi = useMemo(() => addLocalDays(today, UI_MAX_DAYS_AHEAD), [today]);
  const maxByVenue = useMemo(
    () => venueBookingMaxDate(today, venue?.reservationBookingWindow),
    [today, venue?.reservationBookingWindow]
  );
  const maxSelectable = useMemo(() => {
    return maxByVenue.getTime() < maxByUi.getTime() ? maxByVenue : maxByUi;
  }, [maxByVenue, maxByUi]);

  const [dateStr, setDateStr] = useState(() => toDateInputValue(today));
  const [durationMinutes, setDurationMinutes] = useState<30 | 60 | 90>(60);
  const [timeHm, setTimeHm] = useState(() => {
    const q = nextQuarterHour(new Date());
    return `${pad2(q.getHours())}:${pad2(q.getMinutes())}`;
  });

  const profileKey = session?.user?.email ?? "anon";

  const serviceOpensHm = venue
    ? normalizeTimeHm(venue.serviceOpensAt, DEFAULT_SERVICE_OPENS_AT)
    : DEFAULT_SERVICE_OPENS_AT;
  const serviceClosesHm = venue
    ? normalizeTimeHm(venue.serviceClosesAt, DEFAULT_SERVICE_CLOSES_AT)
    : DEFAULT_SERVICE_CLOSES_AT;
  const venueGuestOpenNow = venue
    ? isGuestFacingOpen(new Date(), serviceOpensHm, serviceClosesHm, venue.restaurantVisibilityMode)
    : true;
  const reservationsOpenNow = venue ? venue.reservationBookingEnabled && venueGuestOpenNow : true;

  function reservationClosedMessage(v: VenuePublicStatus): string {
    if (!v.reservationBookingEnabled) {
      return "Online reservations are temporarily closed. Please call the restaurant or try again later.";
    }
    const opens = normalizeTimeHm(v.serviceOpensAt, DEFAULT_SERVICE_OPENS_AT);
    const closes = normalizeTimeHm(v.serviceClosesAt, DEFAULT_SERVICE_CLOSES_AT);
    return `We are currently closed. Reservations open ${nextServiceOpenPhrase(new Date(), opens, closes)}.`;
  }

  const allTimeOptions = useMemo(
    () => buildTimeOptions(durationMinutes, serviceOpensHm, serviceClosesHm),
    [durationMinutes, serviceOpensHm, serviceClosesHm],
  );

  const timeOptionsForPicker = useMemo(() => {
    const picked = parseDateInput(dateStr);
    const isToday = picked !== null && picked.getTime() === today.getTime();
    if (!isToday) return allTimeOptions;
    const threshold = nextQuarterHour(new Date());
    const thStr = `${pad2(threshold.getHours())}:${pad2(threshold.getMinutes())}`;
    return allTimeOptions.filter((t) => t >= thStr);
  }, [allTimeOptions, dateStr, today]);

  useEffect(() => {
    fetchVenueStatus()
      .then(setVenue)
      .catch(() => setVenue(null));
  }, []);

  
  useEffect(() => {
    const picked = parseDateInput(dateStr);
    if (!picked) return;
    if (picked.getTime() < today.getTime()) {
      setDateStr(toDateInputValue(today));
      return;
    }
    if (picked.getTime() > maxSelectable.getTime()) {
      setDateStr(toDateInputValue(maxSelectable));
    }
  }, [dateStr, today, maxSelectable]);

  
  useEffect(() => {
    if (timeOptionsForPicker.length === 0) {
      setTimeHm("");
      return;
    }
    if (timeOptionsForPicker.includes(timeHm)) return;
    setTimeHm(timeOptionsForPicker[0]!);
  }, [timeOptionsForPicker, timeHm]);

  
  const availabilitySummary = useMemo(() => {
    const picked = parseDateInput(dateStr);
    if (!picked) return null;
    const dayLabel = picked.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    const isToday = picked.getTime() === today.getTime();

    if (allTimeOptions.length === 0) {
      return { dayLabel, detail: "No times match this visit length." };
    }

    if (timeOptionsForPicker.length === 0) {
      return {
        dayLabel,
        detail: `No remaining arrival times for a ${durationMinutes}-minute visit. Try another date or length.`,
      };
    }

    const first = formatTimeHm(timeOptionsForPicker[0]!);
    const last = formatTimeHm(timeOptionsForPicker[timeOptionsForPicker.length - 1]!);

    if (isToday) {
      return {
        dayLabel,
        detail: `You can book arrivals from ${first} to ${last} (every 15 minutes). Earlier today is not offered online.`,
      };
    }

    return {
      dayLabel,
      detail: `You can book arrivals from ${first} to ${last} (every 15 minutes). The last times are the latest starts that end by ${formatHmLocalLabel(serviceClosesHm)}.`,
    };
  }, [dateStr, today, allTimeOptions, timeOptionsForPicker, durationMinutes, serviceClosesHm]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setDone(null);
    const form = e.currentTarget;
    const guestName = (form.elements.namedItem("guestName") as HTMLInputElement).value.trim();
    const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim();
    const partySize = Number((form.elements.namedItem("partySize") as HTMLInputElement).value);
    if (!timeHm) {
      setErr("Choose a time for your visit.");
      setPending(false);
      return;
    }
    const reservationTime = combineLocalReservationIso(dateStr, timeHm);
    const seatingPreference = (form.elements.namedItem("seatingPreference") as HTMLSelectElement)
      .value as "ANY" | "OUTDOOR" | "INDOOR";

    setPending(true);
    try {
      
      let liveVenue: VenuePublicStatus | null = null;
      try {
        liveVenue = await fetchVenueStatus();
      } catch {
        liveVenue = null;
      }
      if (liveVenue) {
        const opens = normalizeTimeHm(liveVenue.serviceOpensAt, DEFAULT_SERVICE_OPENS_AT);
        const closes = normalizeTimeHm(liveVenue.serviceClosesAt, DEFAULT_SERVICE_CLOSES_AT);
        const liveOpen =
          liveVenue.reservationBookingEnabled &&
          isGuestFacingOpen(new Date(), opens, closes, liveVenue.restaurantVisibilityMode);
        setVenue(liveVenue);
        if (!liveOpen) {
          setErr(reservationClosedMessage(liveVenue));
          return;
        }
      }

      const res = await createReservation({
        guestName,
        email,
        partySize,
        reservationTime,
        durationMinutes,
        seatingPreference,
      });
      setDone(res);
      form.reset();
      if (session?.user?.name) {
        (form.elements.namedItem("guestName") as HTMLInputElement).value = session.user.name;
      }
      if (session?.user?.email) {
        (form.elements.namedItem("email") as HTMLInputElement).value = session.user.email;
      }
      (form.elements.namedItem("partySize") as HTMLInputElement).value = "2";
      setDateStr(toDateInputValue(today));
      setDurationMinutes(60);
      const q = nextQuarterHour(new Date());
      setTimeHm(`${pad2(q.getHours())}:${pad2(q.getMinutes())}`);
    } catch (cause: unknown) {
      const msg =
        cause instanceof Error && cause.message.trim()
          ? cause.message.trim()
          : "We couldn’t complete your booking. Check your details and try again.";
      setErr(msg);
    } finally {
      setPending(false);
    }
  }

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-stone-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25";

  const oCap = venue?.outdoorCapacity ?? 10;
  const iCap = venue?.indoorCapacity ?? 15;
  const partyMax = Math.max(oCap, iCap);

  const minDateInput = toDateInputValue(today);
  const maxDateInput = toDateInputValue(maxSelectable);

  return (
    <div className="mx-auto max-w-lg px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800/80">The dining room</p>
      <h1 className="mt-2 text-balance font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">Save us a seat</h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-600">
        Pick a night; we&apos;ll either pencil you in or be honest if we need to nudge the time. No ghosting — just
        hospitality.
      </p>

      {venue && !reservationsOpenNow && (
        <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {reservationClosedMessage(venue)}
        </p>
      )}

      {session?.user?.email && (
        <p className="mt-4 text-sm text-stone-600">
          <Link href="/reservations" className="font-medium text-amber-900 underline underline-offset-2">
            Reservations
          </Link>
        </p>
      )}

      {done && (
        <div className="mt-8 rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-5 shadow-sm">
          <p className="font-serif text-lg font-semibold text-emerald-950">Confirmed</p>
          <p className="mt-2 text-sm leading-relaxed text-emerald-900">
            {new Date(done.reservationTime).toLocaleString(undefined, {
              weekday: "short",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
            {" · "}
            {done.partySize} guests · {done.seatingZone === "OUTDOOR" ? "Outdoor" : "Indoor"}
          </p>
        </div>
      )}

      {err && (
        <p className="mt-8 rounded-2xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-900">{err}</p>
      )}

      <form
        key={profileKey}
        onSubmit={onSubmit}
        className="mt-8 space-y-5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:p-6 md:p-8"
      >
        {availabilitySummary && (
          <div className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-700">
            <p className="font-medium text-stone-800">Times for this date</p>
            <p className="mt-1 text-stone-600">
              <span className="font-medium text-stone-800">{availabilitySummary.dayLabel}.</span>{" "}
              {availabilitySummary.detail}
            </p>
          </div>
        )}

        <div>
          <label htmlFor="guestName" className="text-sm font-semibold text-stone-800">
            Name
          </label>
          <input
            id="guestName"
            name="guestName"
            required
            defaultValue={session?.user?.name ?? ""}
            className={inputClass}
            autoComplete="name"
          />
        </div>
        <div>
          <label htmlFor="email" className="text-sm font-semibold text-stone-800">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            defaultValue={session?.user?.email ?? ""}
            className={inputClass}
            autoComplete="email"
          />
        </div>
        <div>
          <label htmlFor="partySize" className="text-sm font-semibold text-stone-800">
            Party size
          </label>
          <input
            id="partySize"
            name="partySize"
            type="number"
            min={1}
            max={partyMax}
            defaultValue={2}
            required
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="durationMinutes" className="text-sm font-semibold text-stone-800">
            Visit length
          </label>
          <select
            id="durationMinutes"
            name="durationMinutes"
            required
            className={inputClass}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value) as 30 | 60 | 90)}
          >
            <option value={30}>30 minutes</option>
            <option value={60}>1 hour</option>
            <option value={90}>90 minutes</option>
          </select>
        </div>
        <div>
          <label htmlFor="seatingPreference" className="text-sm font-semibold text-stone-800">
            Seating
          </label>
          <select id="seatingPreference" name="seatingPreference" required className={inputClass} defaultValue="ANY">
            <option value="ANY">No preference</option>
            <option value="OUTDOOR">Outdoor</option>
            <option value="INDOOR">Indoor</option>
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reservationDate" className="text-sm font-semibold text-stone-800">
              Date
            </label>
            <input
              id="reservationDate"
              type="date"
              name="reservationDate"
              required
              className={inputClass}
              min={minDateInput}
              max={maxDateInput}
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="reservationTime" className="text-sm font-semibold text-stone-800">
              Time
            </label>
            <select
              id="reservationTime"
              name="reservationTime"
              required={timeOptionsForPicker.length > 0}
              className={`${inputClass} font-mono tabular-nums`}
              value={timeOptionsForPicker.length === 0 ? "" : timeHm}
              onChange={(e) => setTimeHm(e.target.value)}
            >
              {timeOptionsForPicker.length === 0 ? (
                <option value="">No times left this day</option>
              ) : null}
              {timeOptionsForPicker.map((t) => (
                <option key={t} value={t}>
                  {(() => {
                    const [hh, mm] = t.split(":").map(Number);
                    const d = new Date(2000, 0, 1, hh, mm);
                    return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
                  })()}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={
            pending ||
            (venue !== null && !reservationsOpenNow) ||
            timeOptionsForPicker.length === 0 ||
            !timeHm
          }
          className="w-full rounded-full bg-gradient-to-br from-stone-900 to-stone-800 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:from-stone-800 hover:to-stone-700 disabled:opacity-60"
        >
          {pending ? "Submitting…" : "Request reservation"}
        </button>
      </form>
    </div>
  );
}
