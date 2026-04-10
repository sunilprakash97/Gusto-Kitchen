import type { RestaurantVisibilityMode, VenuePublicStatus } from "@/lib/api/models";

export const DEFAULT_SERVICE_OPENS_AT = "08:00";
export const DEFAULT_SERVICE_CLOSES_AT = "23:00";

function localMinutes(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

export function normalizeTimeHm(v: string | undefined | null, fallback: string): string {
  if (v == null || v === "") return fallback;
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(v.trim());
  if (!m) return fallback;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) {
    return fallback;
  }
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export function parseHmToMinutes(hm: string): number {
  const n = normalizeTimeHm(hm, DEFAULT_SERVICE_OPENS_AT);
  const [hs, ms] = n.split(":");
  return Number(hs) * 60 + Number(ms);
}

export function isOnlineOrderingAllowedNow(v: VenuePublicStatus, d: Date = new Date()): boolean {
  if (!v.onlineOrdersOpen) return false;
  const opens = normalizeTimeHm(v.serviceOpensAt, DEFAULT_SERVICE_OPENS_AT);
  const closes = normalizeTimeHm(v.serviceClosesAt, DEFAULT_SERVICE_CLOSES_AT);
  return isGuestFacingOpen(d, opens, closes, v.restaurantVisibilityMode);
}

export function isGuestFacingOpen(
  d: Date,
  opensHm: string,
  closesHm: string,
  mode: RestaurantVisibilityMode,
): boolean {
  const nowM = localMinutes(d);
  const openM = parseHmToMinutes(opensHm);
  const closeM = parseHmToMinutes(closesHm);
  const inHours = nowM >= openM && nowM < closeM;
  switch (mode) {
    case "FORCE_CLOSED":
      return false;
    case "FORCE_OPEN":
      return true;
    default:
      return inHours;
  }
}

export function formatHmLocalLabel(hm: string): string {
  const m = parseHmToMinutes(hm);
  const h = Math.floor(m / 60);
  const min = m % 60;
  return new Date(2000, 0, 1, h, min).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatServiceHoursRange(opensHm: string, closesHm: string): string {
  return `${formatHmLocalLabel(opensHm)} – ${formatHmLocalLabel(closesHm)}`;
}

export function nextServiceOpenPhrase(d: Date, opensHm: string, closesHm: string): string {
  const nowM = localMinutes(d);
  const openM = parseHmToMinutes(opensHm);
  const closeM = parseHmToMinutes(closesHm);
  const open = new Date(d);
  if (nowM < openM) {
    open.setHours(Math.floor(openM / 60), openM % 60, 0, 0);
    return `today at ${open.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
  }
  if (nowM >= closeM) {
    open.setDate(open.getDate() + 1);
    open.setHours(Math.floor(openM / 60), openM % 60, 0, 0);
    return `tomorrow at ${open.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
  }
  
  return "later today";
}
