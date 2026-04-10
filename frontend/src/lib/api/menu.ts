import { CACHE_NO_STORE, STAFF_BFF_BASE, errorMessageFromHttpBody, gatewayBase } from "./client";
import { normalizeMenuItem, type MenuItem, type MenuItemWrite } from "./models";
import { staffGet, staffJson } from "./staff-http";

export async function fetchMenu(): Promise<MenuItem[]> {
  const res = await fetch(`${gatewayBase}/api/menu`, CACHE_NO_STORE);
  if (!res.ok) throw new Error("Could not load menu");
  const data: unknown = await res.json();
  if (!Array.isArray(data)) throw new Error("Invalid menu response");
  return data.map(normalizeMenuItem);
}

export async function fetchStaffMenu(): Promise<MenuItem[]> {
  const raw = await staffGet<unknown>("/menu");
  if (!Array.isArray(raw)) throw new Error("Invalid staff menu");
  return raw.map(normalizeMenuItem);
}

export async function createStaffMenuItem(body: MenuItemWrite): Promise<MenuItem> {
  const res = await fetch(`${STAFF_BFF_BASE}/menu`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const raw = await staffJson<unknown>(res, "Could not create menu item");
  return normalizeMenuItem(raw);
}

export async function updateStaffMenuItem(id: number, body: MenuItemWrite): Promise<MenuItem> {
  const payload = {
    name: body.name,
    description: body.description,
    category: body.category,
    price: body.price,
    chefSpecial: body.chefSpecial ?? false,
  };
  const res = await fetch(`${STAFF_BFF_BASE}/menu/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const raw = await staffJson<unknown>(res, "Could not update menu item");
  return normalizeMenuItem(raw);
}

export async function patchStaffMenuItemChefSpecial(id: number, chefSpecial: boolean): Promise<MenuItem> {
  const res = await fetch(`${STAFF_BFF_BASE}/menu/${id}/chef-special`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chefSpecial }),
  });
  const raw = await staffJson<unknown>(res, "Could not update chef special");
  return normalizeMenuItem(raw);
}

export async function deleteStaffMenuItem(id: number): Promise<void> {
  const res = await fetch(`${STAFF_BFF_BASE}/menu/${id}`, { method: "DELETE" });
  if (res.status === 403 || res.status === 401) throw new Error("Staff access denied");
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, "Could not delete menu item"));
}
