import { CACHE_NO_STORE, errorMessageFromHttpBody, gatewayBase, parseJsonText } from "./client";
import {
  DEFAULT_SERVICE_CLOSES_AT,
  DEFAULT_SERVICE_OPENS_AT,
  normalizeTimeHm,
} from "@/lib/restaurantHours";
import type { ReservationBookingWindow, RestaurantVisibilityMode, VenuePublicStatus } from "./models";

function parseVisibilityMode(v: unknown): RestaurantVisibilityMode {
  if (v === "FORCE_OPEN" || v === "FORCE_CLOSED" || v === "SCHEDULE") return v;
  return "SCHEDULE";
}

export async function fetchVenueStatus(): Promise<VenuePublicStatus> {
  const res = await fetch(`${gatewayBase}/api/venue/status`, CACHE_NO_STORE);
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, "Could not load venue status"));
  const data = parseJsonText<Record<string, unknown>>(text, "venue status");
  const win = data.reservationBookingWindow;
  if (win !== "DAY" && win !== "WEEK" && win !== "MONTH") {
    throw new Error("Invalid venue status response");
  }
  const opens = normalizeTimeHm(String(data.serviceOpensAt ?? ""), DEFAULT_SERVICE_OPENS_AT);
  const closes = normalizeTimeHm(String(data.serviceClosesAt ?? ""), DEFAULT_SERVICE_CLOSES_AT);
  return {
    onlineOrdersOpen: Boolean(data.onlineOrdersOpen),
    reservationBookingEnabled: Boolean(data.reservationBookingEnabled),
    reservationBookingWindow: win as ReservationBookingWindow,
    outdoorCapacity: typeof data.outdoorCapacity === "number" ? data.outdoorCapacity : 0,
    indoorCapacity: typeof data.indoorCapacity === "number" ? data.indoorCapacity : 0,
    serviceOpensAt: opens,
    serviceClosesAt: closes,
    restaurantVisibilityMode: parseVisibilityMode(data.restaurantVisibilityMode),
  };
}
