export type MenuItem = {
  id: number;
  name: string;
  description: string;
  category: string;
  price: number;
  
  mealPeriods: string[];
  chefSpecial: boolean;
};

export function normalizeMenuItem(raw: unknown): MenuItem {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid menu item");
  }
  const r = raw as Record<string, unknown>;
  const id = r.id;
  const price = r.price;
  if (typeof id !== "number" || !Number.isFinite(id)) {
    throw new Error("Invalid menu item");
  }
  if (typeof price !== "number" || !Number.isFinite(price)) {
    throw new Error("Invalid menu item");
  }
  const periods = r.mealPeriods;
  return {
    id,
    name: typeof r.name === "string" ? r.name : "",
    description: typeof r.description === "string" ? r.description : "",
    category: typeof r.category === "string" ? r.category : "",
    price,
    mealPeriods: Array.isArray(periods)
      ? periods.filter((p): p is string => typeof p === "string")
      : [],
    chefSpecial: Boolean(r.chefSpecial),
  };
}

export type Reservation = {
  id: number;
  guestName: string;
  email: string;
  partySize: number;
  reservationTime: string;
  durationMinutes: number;
  seatingZone: "OUTDOOR" | "INDOOR";
  mealEndTime: string;
  seatReleasedAt: string;
};

export function normalizeReservation(raw: unknown): Reservation {
  if (!raw || typeof raw !== "object") throw new Error("Invalid reservation");
  const r = raw as Record<string, unknown>;
  const idRaw = r.id;
  const id =
    typeof idRaw === "number" && Number.isFinite(idRaw)
      ? idRaw
      : typeof idRaw === "string" && /^\d+$/.test(idRaw)
        ? Number(idRaw)
        : NaN;
  if (!Number.isFinite(id)) throw new Error("Invalid reservation");
  const zone = r.seatingZone;
  if (zone !== "OUTDOOR" && zone !== "INDOOR") throw new Error("Invalid reservation");
  return {
    id,
    guestName: typeof r.guestName === "string" ? r.guestName : "",
    email: typeof r.email === "string" ? r.email : "",
    partySize: typeof r.partySize === "number" && Number.isFinite(r.partySize) ? r.partySize : 0,
    reservationTime: typeof r.reservationTime === "string" ? r.reservationTime : "",
    durationMinutes:
      typeof r.durationMinutes === "number" && Number.isFinite(r.durationMinutes) ? r.durationMinutes : 0,
    seatingZone: zone,
    mealEndTime: typeof r.mealEndTime === "string" ? r.mealEndTime : "",
    seatReleasedAt: typeof r.seatReleasedAt === "string" ? r.seatReleasedAt : "",
  };
}

export type ReservationStats = {
  outdoorCapacity: number;
  indoorCapacity: number;
  totalCapacity: number;
  outdoorSeatsUsedNow: number;
  indoorSeatsUsedNow: number;
  outdoorSeatsAvailableNow: number;
  indoorSeatsAvailableNow: number;
  activeGuestBookingsNow: number;
  activeWalkInSeatsOutdoor: number;
  activeWalkInSeatsIndoor: number;
  totalSavedBookingsInDb: number;
  serviceOpensAt: string;
  lastSeatingEndsAt: string;
  graceMinutesAfterMeal: number;
  walkInNote: string;
};

export type ReservationBookingWindow = "DAY" | "WEEK" | "MONTH";

export type RestaurantVisibilityMode = "SCHEDULE" | "FORCE_OPEN" | "FORCE_CLOSED";

export type VenuePublicStatus = {
  onlineOrdersOpen: boolean;
  reservationBookingEnabled: boolean;
  reservationBookingWindow: ReservationBookingWindow;
  outdoorCapacity: number;
  indoorCapacity: number;
  serviceOpensAt: string;
  serviceClosesAt: string;
  restaurantVisibilityMode: RestaurantVisibilityMode;
};

export type OrderPipelineCounts = {
  total: number;
  inProgress: number;
  completed: number;
};

export type StaffVenueSettings = {
  onlineOrdersEnabled: boolean;
  reservationBookingEnabled: boolean;
  reservationBookingWindow: ReservationBookingWindow;
  outdoorCapacityEffective: number;
  indoorCapacityEffective: number;
  outdoorSeatCapOverride: number | null;
  indoorSeatCapOverride: number | null;
  serviceOpensAt: string;
  serviceClosesAt: string;
  restaurantVisibilityMode: RestaurantVisibilityMode;
  restaurantOpenNow: boolean;
};

export type StaffOperationsDashboardBundle = {
  venue: StaffVenueSettings | null;
  orders: OrderPipelineCounts | null;
  floor: ReservationStats | null;
  errors: {
    venue?: string;
    orders?: string;
    floor?: string;
  };
};

export type OrderLinePayload = {
  menuItemId: number;
  name: string;
  quantity: number;
  unitPrice: number;
};

export type CreateOrderInput = {
  customerEmail: string;
  customerName: string;
  amountCents: number;
  lineItems: OrderLinePayload[];
  addressLine1: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
};

export type OrderSummary = {
  id: string;
  status: string;
  amountCents: number;
  createdAt: string;
};

export type OrderLineDetail = {
  menuItemId: number;
  name: string;
  quantity: number;
  unitPrice: number;
};

export type OrderStatusEvent = {
  code: string;
  title: string;
  detail: string;
  at: string;
};

export type PendingStep = {
  code: string;
  label: string;
  completed: boolean;
  current: boolean;
};

export type OrderDetail = {
  id: string;
  customerEmail: string;
  status: string;
  amountCents: number;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  lineItems: OrderLineDetail[];
  createdAt: string;
  history: OrderStatusEvent[];
  pendingSteps: PendingStep[];
};

export type Profile = {
  email: string;
  displayName: string;
  phone: string;
  defaultAddressLine1: string;
  defaultAddressLine2: string;
  defaultCity: string;
  defaultRegion: string;
  defaultPostalCode: string;
  defaultCountry: string;
};

export type CreateReservationInput = {
  guestName: string;
  email: string;
  partySize: number;
  reservationTime: string;
  durationMinutes: 30 | 60 | 90;
  seatingPreference?: "ANY" | "OUTDOOR" | "INDOOR";
};

export type ReservationQueuedPayload = {
  placementId: string;
  status: string;
};

export type ReservationPlacementPayload = {
  status: string;
  reservationId?: number | null;
  waitlistId?: number | null;
  queuePosition?: number | null;
  message?: string | null;
  error?: string | null;
};

export type WaitlistStatus = {
  id: number;
  status: string;
  queuePositionAtEntry: number;
  slotKey: string;
  fulfilledReservationId: number | null;
};

export type OrderPlacementStatus = {
  status: "PENDING" | "READY" | "FAILED";
  orderId?: string;
  orderStatus?: string;
  error?: string;
};

export type StaffOrderSummary = {
  id: string;
  customerEmail: string;
  customerName: string;
  status: string;
  amountCents: number;
  createdAt: string;
};

export type StaffCustomerSummary = {
  email: string;
  displayName: string;
  orderCount: number;
  totalSpentCents: number;
};

export type StaffOrdersQuery = {
  status?: string;
  q?: string;
  
  from?: string;
  to?: string;
  sort?: "newest" | "oldest" | "amountHigh" | "amountLow";
};

export type StaffCustomersQuery = {
  q?: string;
  sort?: "email" | "spentDesc" | "spentAsc" | "ordersDesc" | "ordersAsc";
};

export type MenuItemWrite = {
  name: string;
  description: string;
  category: string;
  price: number;
  
  chefSpecial?: boolean;
};
