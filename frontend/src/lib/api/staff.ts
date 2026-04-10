import { CACHE_NO_STORE, STAFF_BFF_BASE } from "./client";
import type {
  OrderDetail,
  OrderPipelineCounts,
  ReservationStats,
  StaffCustomerSummary,
  StaffCustomersQuery,
  StaffOperationsDashboardBundle,
  StaffOrderSummary,
  StaffOrdersQuery,
  StaffVenueSettings,
} from "./models";
import { staffGet, staffJson } from "./staff-http";

function settledErrorMessage(reason: unknown, fallback: string): string {
  if (reason instanceof Error && reason.message) return reason.message;
  return fallback;
}

export async function loadStaffOperationsDashboard(): Promise<StaffOperationsDashboardBundle> {
  const errors: StaffOperationsDashboardBundle["errors"] = {};
  const [venueR, ordersR, floorR] = await Promise.allSettled([
    fetchStaffVenueSettings(),
    staffGet<OrderPipelineCounts>("/operations/order-pipeline-counts"),
    staffGet<ReservationStats>("/operations/reservation-floor-stats"),
  ]);

  let venue: StaffVenueSettings | null = null;
  if (venueR.status === "fulfilled") {
    venue = venueR.value;
  } else {
    errors.venue = settledErrorMessage(venueR.reason, "Could not load venue settings");
  }

  let orders: OrderPipelineCounts | null = null;
  if (ordersR.status === "fulfilled") {
    orders = ordersR.value;
  } else {
    errors.orders = settledErrorMessage(ordersR.reason, "Could not load order stats");
  }

  let floor: ReservationStats | null = null;
  if (floorR.status === "fulfilled") {
    floor = floorR.value;
  } else {
    errors.floor = settledErrorMessage(floorR.reason, "Could not load floor stats");
  }

  return { venue, orders, floor, errors };
}

export async function fetchStaffVenueSettings(): Promise<StaffVenueSettings> {
  return staffGet<StaffVenueSettings>("/venue-settings");
}

export async function updateStaffVenueSettings(body: {
  onlineOrdersEnabled: boolean;
  reservationBookingEnabled: boolean;
  reservationBookingWindow: StaffVenueSettings["reservationBookingWindow"];
  outdoorSeatCapOverride: number | null;
  indoorSeatCapOverride: number | null;
  serviceOpensAt: string;
  serviceClosesAt: string;
  restaurantVisibilityMode: StaffVenueSettings["restaurantVisibilityMode"];
}): Promise<StaffVenueSettings> {
  const res = await fetch(`${STAFF_BFF_BASE}/venue-settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return staffJson<StaffVenueSettings>(res, "Could not save venue settings");
}

export async function fetchStaffOrders(query?: StaffOrdersQuery): Promise<StaffOrderSummary[]> {
  const q = new URLSearchParams();
  if (query?.status && query.status !== "ALL") q.set("status", query.status);
  if (query?.q?.trim()) q.set("q", query.q.trim());
  if (query?.from) q.set("from", query.from);
  if (query?.to) q.set("to", query.to);
  if (query?.sort) q.set("sort", query.sort);
  const qs = q.toString();
  const res = await fetch(`${STAFF_BFF_BASE}/orders${qs ? `?${qs}` : ""}`, CACHE_NO_STORE);
  return staffJson<StaffOrderSummary[]>(res);
}

export async function fetchStaffCustomers(query?: StaffCustomersQuery): Promise<StaffCustomerSummary[]> {
  const q = new URLSearchParams();
  if (query?.q?.trim()) q.set("q", query.q.trim());
  if (query?.sort) q.set("sort", query.sort);
  const qs = q.toString();
  const res = await fetch(`${STAFF_BFF_BASE}/customers${qs ? `?${qs}` : ""}`, CACHE_NO_STORE);
  return staffJson<StaffCustomerSummary[]>(res);
}

export async function fetchStaffOrderDetail(orderId: string): Promise<OrderDetail> {
  if (!orderId?.trim()) throw new Error("Order id is required.");
  const res = await fetch(`${STAFF_BFF_BASE}/orders/${encodeURIComponent(orderId)}`, CACHE_NO_STORE);
  return staffJson<OrderDetail>(res, "Could not load order");
}
