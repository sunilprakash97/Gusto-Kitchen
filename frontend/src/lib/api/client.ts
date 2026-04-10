
function apiBase(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim() ?? "";
  if (!raw) return "/api/gateway";
  return raw.replace(/\/$/, "");
}

export const gatewayBase = apiBase();

export const STAFF_BFF_BASE = "/api/staff";

export const CACHE_NO_STORE: RequestInit = { cache: "no-store" };

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function backoffPlacementPoll(attempt: number): Promise<void> {
  const ms = Math.min(2000, Math.round(280 * 1.35 ** Math.min(attempt, 12)));
  await sleep(ms);
}

export function requireApiEmail(email: string | null | undefined): string {
  const t = typeof email === "string" ? email.trim() : "";
  if (!t) throw new Error("Sign in is required.");
  return t;
}

export function errorMessageFromHttpBody(text: string, fallback: string): string {
  const trimmed = text.trim();
  if (!trimmed) return fallback;
  try {
    const j = JSON.parse(trimmed) as { error?: string };
    if (typeof j.error === "string" && j.error.trim()) return j.error.trim();
  } catch {
    
  }
  return trimmed.length > 280 ? fallback : trimmed;
}

export function parseJsonText<T>(text: string, context: string): T {
  const trimmed = text.trim();
  if (!trimmed) throw new Error(`Empty response (${context})`);
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(`Invalid JSON from server (${context})`);
  }
}
