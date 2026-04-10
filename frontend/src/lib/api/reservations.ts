import {
  CACHE_NO_STORE,
  backoffPlacementPoll,
  errorMessageFromHttpBody,
  gatewayBase,
  parseJsonText,
  requireApiEmail,
} from "./client";
import {
  normalizeReservation,
  type CreateReservationInput,
  type Reservation,
  type ReservationPlacementPayload,
  type ReservationQueuedPayload,
  type WaitlistStatus,
} from "./models";
import { staffGet } from "./staff-http";

async function waitForReservationPlacement(placementId: string, email: string): Promise<Reservation> {
  const deadline = Date.now() + 900_000;
  let attempt = 0;
  while (Date.now() < deadline) {
    const res = await fetch(
      `${gatewayBase}/api/reservations/placement/${encodeURIComponent(placementId)}`,
      CACHE_NO_STORE
    );
    const bodyText = await res.text();
    if (!res.ok) {
      throw new Error(errorMessageFromHttpBody(bodyText, "Could not check reservation status"));
    }
    const data = parseJsonText<ReservationPlacementPayload>(bodyText, "reservation placement");
    const st = data.status;
    if (st === "CONFIRMED" || st === "READY") {
      const rid = data.reservationId;
      if (rid != null && Number.isFinite(Number(rid))) {
        return fetchReservationLookup(Number(rid), email);
      }
    }
    if (st === "REJECTED" || st === "FAILED") {
      const msg = (data.message ?? data.error)?.trim();
      throw new Error(msg || "Booking not available.");
    }
    if (st === "WAITLISTED") {
      
    }
    await backoffPlacementPoll(attempt++);
  }
  throw new Error(
    "Confirmation is taking longer than expected. Check Reservations or your waitlist status."
  );
}

export async function fetchWaitlistLookup(id: number, email: string): Promise<WaitlistStatus> {
  const q = new URLSearchParams({ id: String(id), email: requireApiEmail(email) });
  const res = await fetch(`${gatewayBase}/api/reservations/waitlist/lookup?${q}`, CACHE_NO_STORE);
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, "Could not load waitlist entry"));
  const raw = parseJsonText<Record<string, unknown>>(text, "waitlist lookup");
  const idRaw = raw.id;
  const idNum =
    typeof idRaw === "number" && Number.isFinite(idRaw)
      ? idRaw
      : typeof idRaw === "string" && /^\d+$/.test(idRaw)
        ? Number(idRaw)
        : NaN;
  if (!Number.isFinite(idNum)) throw new Error("Invalid waitlist response");
  const fulfilled = raw.fulfilledReservationId;
  return {
    id: idNum,
    status: typeof raw.status === "string" ? raw.status : "",
    queuePositionAtEntry:
      typeof raw.queuePositionAtEntry === "number" && Number.isFinite(raw.queuePositionAtEntry)
        ? raw.queuePositionAtEntry
        : 0,
    slotKey: typeof raw.slotKey === "string" ? raw.slotKey : "",
    fulfilledReservationId:
      typeof fulfilled === "number" && Number.isFinite(fulfilled)
        ? fulfilled
        : typeof fulfilled === "string" && /^\d+$/.test(fulfilled)
          ? Number(fulfilled)
          : null,
  };
}

export async function fetchReservationLookup(id: number, email: string): Promise<Reservation> {
  const q = new URLSearchParams({ id: String(id), email: requireApiEmail(email) });
  const res = await fetch(`${gatewayBase}/api/reservations/lookup?${q}`, CACHE_NO_STORE);
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, "Could not load reservation"));
  return normalizeReservation(parseJsonText<unknown>(text, "reservation lookup"));
}

export async function createReservation(body: CreateReservationInput): Promise<Reservation> {
  const payload: Record<string, unknown> = {
    guestName: body.guestName,
    email: body.email,
    partySize: body.partySize,
    reservationTime: body.reservationTime,
    durationMinutes: body.durationMinutes,
  };
  if (body.seatingPreference && body.seatingPreference !== "ANY") {
    payload.seatingPreference = body.seatingPreference;
  }
  const res = await fetch(`${gatewayBase}/api/reservations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (res.status === 403) {
    throw new Error(errorMessageFromHttpBody(text, "Reservations are closed"));
  }
  if (res.status !== 202) {
    throw new Error(errorMessageFromHttpBody(text, "Could not queue reservation"));
  }
  const queued = parseJsonText<ReservationQueuedPayload>(text, "reservation queue");
  if (typeof queued.placementId !== "string" || !queued.placementId.trim()) {
    throw new Error("Invalid reservation queue response");
  }
  return waitForReservationPlacement(queued.placementId, body.email);
}

export async function fetchMyReservations(email: string): Promise<Reservation[]> {
  const q = new URLSearchParams({ email: requireApiEmail(email) });
  const res = await fetch(`${gatewayBase}/api/reservations?${q}`, CACHE_NO_STORE);
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, "Could not load reservations"));
  const data = parseJsonText<unknown>(text, "reservations list");
  if (!Array.isArray(data)) throw new Error("Invalid reservations response");
  return data.map(normalizeReservation);
}

export async function fetchStaffReservations(): Promise<Reservation[]> {
  const raw = await staffGet<unknown>("/reservations");
  if (!Array.isArray(raw)) throw new Error("Invalid staff reservations");
  return raw.map(normalizeReservation);
}
