import { CACHE_NO_STORE, STAFF_BFF_BASE, errorMessageFromHttpBody, parseJsonText } from "./client";

export async function staffJson<T>(res: Response, fallbackMessage = "Request failed"): Promise<T> {
  if (res.status === 403 || res.status === 401) {
    await res.text().catch(() => {});
    throw new Error("Staff access denied");
  }
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, fallbackMessage));
  return parseJsonText<T>(text, "staff API");
}

export async function staffGet<T>(path: string): Promise<T> {
  const p = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(`${STAFF_BFF_BASE}${p}`, CACHE_NO_STORE);
  return staffJson<T>(res);
}
