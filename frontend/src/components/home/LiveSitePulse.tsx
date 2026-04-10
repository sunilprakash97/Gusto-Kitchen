"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchVenueStatus, type VenuePublicStatus } from "@/lib/api";
import {
  DEFAULT_SERVICE_CLOSES_AT,
  DEFAULT_SERVICE_OPENS_AT,
  formatHmLocalLabel,
  formatServiceHoursRange,
  isGuestFacingOpen,
  nextServiceOpenPhrase,
} from "@/lib/restaurantHours";

const ROTATE_MS = 4500;
const VENUE_POLL_MS = 60_000;
const CLOCK_TICK_MS = 60_000;

function buildMessages(venue: VenuePublicStatus | null, openNow: boolean): string[] {
  const opens = venue?.serviceOpensAt ?? DEFAULT_SERVICE_OPENS_AT;
  const closes = venue?.serviceClosesAt ?? DEFAULT_SERVICE_CLOSES_AT;
  const mode = venue?.restaurantVisibilityMode ?? "SCHEDULE";
  const hours = formatServiceHoursRange(opens, closes);

  if (!venue) {
    return [`Checking hours & online options… · Typical service ${hours}`];
  }

  const orderLine = venue.onlineOrdersOpen
    ? "Online orders: open — order ahead for pickup"
    : "Online orders: paused — check back soon";

  const resLine = venue.reservationBookingEnabled
    ? "Reservations: open — book your next table"
    : "Reservations: paused — call us for special requests";

  if (openNow) {
    return [
      `Open now · Dining & pickup through ${formatHmLocalLabel(closes)}`,
      orderLine,
      resLine,
      "Kitchen live — fired to order when you’re here or on the way",
    ];
  }

  const reopen =
    mode === "FORCE_CLOSED"
      ? "We’re closed right now — thanks for your patience; we’ll be back soon."
      : `We’re closed · Reopens ${nextServiceOpenPhrase(new Date(), opens, closes)} · Service ${hours}`;

  return [reopen, orderLine, resLine];
}

export function LiveSitePulse() {
  const [i, setI] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [venue, setVenue] = useState<VenuePublicStatus | null>(null);

  const openNow = useMemo(() => {
    const opens = venue?.serviceOpensAt ?? DEFAULT_SERVICE_OPENS_AT;
    const closes = venue?.serviceClosesAt ?? DEFAULT_SERVICE_CLOSES_AT;
    const mode = venue?.restaurantVisibilityMode ?? "SCHEDULE";
    return isGuestFacingOpen(now, opens, closes, mode);
  }, [now, venue]);

  const messages = useMemo(() => buildMessages(venue, openNow), [venue, openNow]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), CLOCK_TICK_MS);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetchVenueStatus()
        .then((v) => {
          if (!cancelled) setVenue(v);
        })
        .catch(() => {
          if (!cancelled) setVenue(null);
        });
    };
    load();
    const poll = window.setInterval(load, VENUE_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, []);

  useEffect(() => {
    setI(0);
  }, [messages]);

  useEffect(() => {
    if (messages.length <= 1) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % messages.length), ROTATE_MS);
    return () => window.clearInterval(t);
  }, [messages.length]);

  const chipLabel = openNow ? "Open now" : "Closed";
  const showLivePing = openNow;

  return (
    <div className="border-b border-amber-200/60 bg-gradient-to-r from-amber-100/90 via-orange-50/95 to-amber-100/90">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-4 py-2.5 sm:justify-between sm:px-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-950 sm:text-sm">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            {showLivePing ? (
              <>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white/80" />
              </>
            ) : (
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-stone-400 ring-2 ring-white/80" />
            )}
          </span>
          <span className="hidden sm:inline">{openNow ? "Live" : "Status"}</span>
        </div>
        <p
          className="max-w-[min(100%,42rem)] text-center text-xs font-medium text-amber-950/95 transition-opacity duration-300 sm:text-left sm:text-sm"
          key={i}
        >
          {messages[i] ?? messages[0]}
        </p>
        <span className="hidden shrink-0 rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-900 shadow-sm sm:block sm:text-xs">
          {chipLabel}
        </span>
      </div>
    </div>
  );
}
