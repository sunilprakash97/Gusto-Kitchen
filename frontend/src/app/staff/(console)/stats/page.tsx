"use client";

import { useSession } from "next-auth/react";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import {
  loadStaffOperationsDashboard,
  updateStaffVenueSettings,
  type RestaurantVisibilityMode,
  type StaffOperationsDashboardBundle,
  type ReservationBookingWindow,
} from "@/lib/api";
import {
  DEFAULT_SERVICE_CLOSES_AT,
  DEFAULT_SERVICE_OPENS_AT,
  formatServiceHoursRange,
  isGuestFacingOpen,
  normalizeTimeHm,
  parseHmToMinutes,
} from "@/lib/restaurantHours";

const DEFAULT_OUTDOOR_SEATS = 10;
const DEFAULT_INDOOR_SEATS = 15;

export default function StaffStatsPage() {
  const { data: session, status } = useSession();
  const email = session?.user?.email ?? "";
  const [bundle, setBundle] = useState<StaffOperationsDashboardBundle | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [onlineOrdersEnabled, setOnlineOrdersEnabled] = useState(true);
  const [reservationBookingEnabled, setReservationBookingEnabled] = useState(true);
  const [bookingWindow, setBookingWindow] = useState<ReservationBookingWindow>("WEEK");
  const [outdoorOverride, setOutdoorOverride] = useState("");
  const [indoorOverride, setIndoorOverride] = useState("");
  const [serviceOpensAt, setServiceOpensAt] = useState(DEFAULT_SERVICE_OPENS_AT);
  const [serviceClosesAt, setServiceClosesAt] = useState(DEFAULT_SERVICE_CLOSES_AT);
  const [restaurantVisibilityMode, setRestaurantVisibilityMode] =
    useState<RestaurantVisibilityMode>("SCHEDULE");

  const load = useCallback(async () => {
    if (!email) return;
    setErr(null);
    try {
      const b = await loadStaffOperationsDashboard();
      setBundle(b);
      const v = b.venue;
      if (v) {
        setOnlineOrdersEnabled(v.onlineOrdersEnabled);
        setReservationBookingEnabled(v.reservationBookingEnabled);
        setBookingWindow(v.reservationBookingWindow);
        setOutdoorOverride(v.outdoorSeatCapOverride != null ? String(v.outdoorSeatCapOverride) : "");
        setIndoorOverride(v.indoorSeatCapOverride != null ? String(v.indoorSeatCapOverride) : "");
        setServiceOpensAt(normalizeTimeHm(v.serviceOpensAt, DEFAULT_SERVICE_OPENS_AT));
        setServiceClosesAt(normalizeTimeHm(v.serviceClosesAt, DEFAULT_SERVICE_CLOSES_AT));
        setRestaurantVisibilityMode(v.restaurantVisibilityMode ?? "SCHEDULE");
      }
      const failed = [b.errors.venue, b.errors.orders, b.errors.floor].filter(Boolean);
      if (failed.length === 3) {
        setErr(failed.join(" · "));
      }
    } catch (e: unknown) {
      setBundle(null);
      setErr(e instanceof Error ? e.message : "Could not load dashboard");
    }
  }, [email]);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(t);
  }, [load]);

  async function onSaveVenue(e: FormEvent) {
    e.preventDefault();
    if (!email) return;
    setSaving(true);
    setErr(null);
    try {
      const o = outdoorOverride.trim();
      const i = indoorOverride.trim();
      const oNum = o === "" ? null : Number.parseInt(o, 10);
      const iNum = i === "" ? null : Number.parseInt(i, 10);
      if (o !== "" && !Number.isFinite(oNum)) {
        setErr("Outdoor cap must be a number.");
        return;
      }
      if (i !== "" && !Number.isFinite(iNum)) {
        setErr("Indoor cap must be a number.");
        return;
      }
      let outdoorSend = o === "" ? null : oNum;
      let indoorSend = i === "" ? null : iNum;
      if (outdoorSend != null && outdoorSend === DEFAULT_OUTDOOR_SEATS) outdoorSend = null;
      if (indoorSend != null && indoorSend === DEFAULT_INDOOR_SEATS) indoorSend = null;
      const openHm = normalizeTimeHm(serviceOpensAt, DEFAULT_SERVICE_OPENS_AT);
      const closeHm = normalizeTimeHm(serviceClosesAt, DEFAULT_SERVICE_CLOSES_AT);
      if (parseHmToMinutes(openHm) >= parseHmToMinutes(closeHm)) {
        setErr("Service open time must be before closing / last-seating time.");
        return;
      }
      await updateStaffVenueSettings({
        onlineOrdersEnabled,
        reservationBookingEnabled,
        reservationBookingWindow: bookingWindow,
        outdoorSeatCapOverride: outdoorSend,
        indoorSeatCapOverride: indoorSend,
        serviceOpensAt: openHm,
        serviceClosesAt: closeHm,
        restaurantVisibilityMode,
      });
      await load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-[30vh] items-center justify-center rounded-2xl border border-stone-200 bg-white">
        <p className="text-sm text-stone-600">Loading…</p>
      </div>
    );
  }

  const orders = bundle?.orders;
  const stats = bundle?.floor;
  const venue = bundle?.venue;
  const sliceErrors = bundle?.errors;

  const guestOpenPreview = isGuestFacingOpen(
    new Date(),
    normalizeTimeHm(serviceOpensAt, DEFAULT_SERVICE_OPENS_AT),
    normalizeTimeHm(serviceClosesAt, DEFAULT_SERVICE_CLOSES_AT),
    restaurantVisibilityMode,
  );

  return (
    <div className="space-y-8">
      <StaffPageHeader
        eyebrow="Operations"
        title="Venue dashboard"
        description="Set service hours and open/closed behavior, toggle online orders and reservations, booking window, optional seat limits, and monitor the floor."
      />

      {err && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>
      )}
      {!err && sliceErrors && (sliceErrors.venue || sliceErrors.orders || sliceErrors.floor) && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Some sections could not load. Use Refresh or check the gateway and services.{" "}
          {[sliceErrors.venue, sliceErrors.orders, sliceErrors.floor].filter(Boolean).join(" · ")}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50"
        >
          Refresh now
        </button>
      </div>

      {!bundle ? (
        <div className="h-40 animate-pulse rounded-2xl bg-stone-200/50" />
      ) : (
        <>
          <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="font-serif text-lg font-semibold text-stone-900">Orders (all time)</h2>
            <p className="mt-1 text-sm text-stone-600">
              In progress = paid and moving through kitchen (not yet complete).
            </p>
            {!orders ? (
              <p className="mt-4 text-sm text-red-700">{sliceErrors?.orders ?? "Order stats unavailable."}</p>
            ) : (
              <dl className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-stone-50 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Total orders</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-stone-900">{orders.total}</dd>
                </div>
                <div className="rounded-xl bg-sky-50/80 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-sky-800">In progress</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-sky-950">{orders.inProgress}</dd>
                </div>
                <div className="rounded-xl bg-emerald-50/80 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Completed</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-emerald-950">{orders.completed}</dd>
                </div>
              </dl>
            )}
          </section>

          <form
            onSubmit={(e) => void onSaveVenue(e)}
            className="space-y-6 rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/50 to-white p-4 shadow-sm sm:p-6"
          >
            <h2 className="font-serif text-lg font-semibold text-stone-900">Guest-facing controls</h2>
            <p className="text-sm text-stone-600">
              Closing online orders blocks new checkout. Closing reservations stops new table requests; existing bookings
              stay on the books.
            </p>
            <div className="flex flex-wrap gap-6">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-stone-800">
                <input
                  type="checkbox"
                  checked={onlineOrdersEnabled}
                  onChange={(e) => setOnlineOrdersEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-400 text-amber-700"
                />
                Online orders open
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-stone-800">
                <input
                  type="checkbox"
                  checked={reservationBookingEnabled}
                  onChange={(e) => setReservationBookingEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-400 text-amber-700"
                />
                Reservation booking open
              </label>
            </div>

            <div className="rounded-xl border border-amber-200/80 bg-white/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Service hours (guest-facing)
              </p>
              <p className="mt-1 text-sm text-stone-600">
                Same-day wall clock as your browser; production should run venue services in the restaurant timezone. Close
                time is when the last meal must finish — it drives reservation slots and the site pulse.
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="font-medium text-stone-800">Open</span>
                  <input
                    type="time"
                    value={serviceOpensAt}
                    onChange={(e) => setServiceOpensAt(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm [color-scheme:light]"
                  />
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-stone-800">Last seating ends</span>
                  <input
                    type="time"
                    value={serviceClosesAt}
                    onChange={(e) => setServiceClosesAt(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm [color-scheme:light]"
                  />
                </label>
              </div>
              <fieldset className="mt-4">
                <legend className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Open / closed override
                </legend>
                <div className="mt-2 space-y-2 text-sm text-stone-800">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="visMode"
                      checked={restaurantVisibilityMode === "SCHEDULE"}
                      onChange={() => setRestaurantVisibilityMode("SCHEDULE")}
                      className="h-4 w-4 border-stone-400 text-amber-700"
                    />
                    Follow hours above
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="visMode"
                      checked={restaurantVisibilityMode === "FORCE_OPEN"}
                      onChange={() => setRestaurantVisibilityMode("FORCE_OPEN")}
                      className="h-4 w-4 border-stone-400 text-amber-700"
                    />
                    Force open (show as open even outside hours)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="visMode"
                      checked={restaurantVisibilityMode === "FORCE_CLOSED"}
                      onChange={() => setRestaurantVisibilityMode("FORCE_CLOSED")}
                      className="h-4 w-4 border-stone-400 text-amber-700"
                    />
                    Force closed (show as closed even during hours)
                  </label>
                </div>
              </fieldset>
              <p className="mt-4 text-sm text-stone-700">
                <span className="font-semibold text-stone-900">Guest preview now:</span>{" "}
                {guestOpenPreview ? (
                  <span className="text-emerald-800">Open</span>
                ) : (
                  <span className="text-stone-600">Closed</span>
                )}
                <span className="text-stone-500">
                  {" "}
                  · Hours {formatServiceHoursRange(normalizeTimeHm(serviceOpensAt, DEFAULT_SERVICE_OPENS_AT), normalizeTimeHm(serviceClosesAt, DEFAULT_SERVICE_CLOSES_AT))}
                </span>
              </p>
              {venue && (
                <p className="mt-1 text-xs text-stone-500">
                  Last saved server snapshot was {venue.restaurantOpenNow ? "open" : "closed"} when settings were loaded.
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                How far ahead guests may book
              </label>
              <select
                value={bookingWindow}
                onChange={(e) => setBookingWindow(e.target.value as ReservationBookingWindow)}
                className="mt-1.5 w-full max-w-md rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm [color-scheme:light]"
              >
                <option value="DAY">Same day only</option>
                <option value="WEEK">This week (7 days)</option>
                <option value="MONTH">This month (30 days)</option>
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-medium text-stone-800">Outdoor seating capacity</span>
                <p className="text-xs text-stone-500">
                  House default is {DEFAULT_OUTDOOR_SEATS}. Only enter a number if your venue limit is different —
                  same as default is saved as &ldquo;use house default.&rdquo;
                </p>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={outdoorOverride}
                  onChange={(e) => setOutdoorOverride(e.target.value)}
                  placeholder={`Default ${DEFAULT_OUTDOOR_SEATS}`}
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm [color-scheme:light]"
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium text-stone-800">Indoor seating capacity</span>
                <p className="text-xs text-stone-500">
                  House default is {DEFAULT_INDOOR_SEATS}. Only enter a number if your venue limit is different —
                  same as default is saved as &ldquo;use house default.&rdquo;
                </p>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={indoorOverride}
                  onChange={(e) => setIndoorOverride(e.target.value)}
                  placeholder={`Default ${DEFAULT_INDOOR_SEATS}`}
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm [color-scheme:light]"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={saving || !venue}
              className="rounded-full bg-stone-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save venue settings"}
            </button>
            {!venue && (
              <p className="text-sm text-red-700">
                {sliceErrors?.venue ?? "Venue settings not loaded — cannot save until this section loads."}
              </p>
            )}
          </form>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
              <h2 className="font-serif text-lg font-semibold text-stone-900">Right now (floor)</h2>
              <p className="mt-1 text-sm text-stone-600">
                Uses effective caps from settings. Counts include 15 min grace after meal end.
              </p>
              {!stats ? (
                <p className="mt-4 text-sm text-red-700">{sliceErrors?.floor ?? "Floor stats unavailable."}</p>
              ) : (
                <>
              <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-stone-50 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Outdoor</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-stone-900">
                    {stats.outdoorSeatsUsedNow} / {stats.outdoorCapacity}
                  </dd>
                  <p className="mt-1 text-xs text-stone-600">{stats.outdoorSeatsAvailableNow} available</p>
                </div>
                <div className="rounded-xl bg-stone-50 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Indoor</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-stone-900">
                    {stats.indoorSeatsUsedNow} / {stats.indoorCapacity}
                  </dd>
                  <p className="mt-1 text-xs text-stone-600">{stats.indoorSeatsAvailableNow} available</p>
                </div>
              </dl>
              <p className="mt-4 text-sm text-stone-700">
                <span className="font-semibold text-stone-900">{stats.totalCapacity}</span> total capacity ·{" "}
                <span className="font-semibold text-stone-900">{stats.activeGuestBookingsNow}</span> guest bookings
                on the floor
              </p>
                </>
              )}
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
              <h2 className="font-serif text-lg font-semibold text-stone-900">Walk-in simulation</h2>
              {!stats ? (
                <p className="mt-2 text-sm text-stone-500">Load floor stats to see walk-in simulation.</p>
              ) : (
                <>
              <p className="mt-1 text-sm text-stone-600">{stats.walkInNote}</p>
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-stone-100 pb-3">
                  <dt className="text-stone-600">Walk-in seats (outdoor)</dt>
                  <dd className="font-semibold tabular-nums text-stone-900">{stats.activeWalkInSeatsOutdoor}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-stone-100 pb-3">
                  <dt className="text-stone-600">Walk-in seats (indoor)</dt>
                  <dd className="font-semibold tabular-nums text-stone-900">{stats.activeWalkInSeatsIndoor}</dd>
                </div>
                <div className="flex justify-between gap-4 pt-1">
                  <dt className="text-stone-600">Saved guest bookings</dt>
                  <dd className="font-semibold tabular-nums text-stone-900">{stats.totalSavedBookingsInDb}</dd>
                </div>
              </dl>
                </>
              )}
            </section>

            <section className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-orange-50/50 p-4 shadow-sm sm:p-6 lg:col-span-2">
              <h2 className="font-serif text-lg font-semibold text-amber-950">House rules</h2>
              {!stats ? (
                <p className="mt-3 text-sm text-amber-950/80">Load floor stats for service window and grace period.</p>
              ) : (
              <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-amber-950/90">
                <li>
                  Service window: <strong>{stats.serviceOpensAt}</strong> – last seating ends{" "}
                  <strong>{stats.lastSeatingEndsAt}</strong>
                </li>
                <li>Reservation times: 15-minute steps only; stays 30, 60, or 90 minutes</li>
                <li>New bookings are handled in the background so busy rushes don&apos;t slow down confirmations</li>
                <li>After each stay, {stats.graceMinutesAfterMeal} minutes grace before seats return to the pool</li>
              </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
