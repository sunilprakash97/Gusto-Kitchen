
export const EMAIL_LIKE = /^[^\s@]+@[^\s@]+$/;

const LIMITS = {
  name: 120,
  address: 200,
  city: 80,
  region: 80,
  postal: 32,
  country: 80,
  lineName: 200,
  displayName: 120,
  phone: 40,
  passwordMin: 8,
  passwordMax: 128,
} as const;

export function assertEmailLike(value: string, label = "Email"): void {
  const t = value.trim();
  if (t.length < 3 || t.length > 320) throw new Error(`${label} length is invalid.`);
  if (!EMAIL_LIKE.test(t)) throw new Error(`${label} format is invalid.`);
}

export function validateRegisterBody(body: { email: string; password: string; displayName?: string }): void {
  assertEmailLike(body.email, "Email");
  if (body.password.length < LIMITS.passwordMin || body.password.length > LIMITS.passwordMax) {
    throw new Error(`Password must be ${LIMITS.passwordMin}–${LIMITS.passwordMax} characters.`);
  }
  if (body.displayName != null && body.displayName.length > LIMITS.displayName) {
    throw new Error("Display name is too long.");
  }
}

export type ProfilePayload = {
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

export function validateProfilePayload(body: ProfilePayload): ProfilePayload {
  assertEmailLike(body.email, "Email");
  const clamp = (s: string, max: number) => (s.length > max ? s.slice(0, max) : s);
  return {
    email: body.email.trim(),
    displayName: clamp(body.displayName.trim(), LIMITS.displayName),
    phone: clamp(body.phone.trim(), LIMITS.phone),
    defaultAddressLine1: clamp(body.defaultAddressLine1.trim(), LIMITS.address),
    defaultAddressLine2: clamp(body.defaultAddressLine2.trim(), LIMITS.address),
    defaultCity: clamp(body.defaultCity.trim(), LIMITS.city),
    defaultRegion: clamp(body.defaultRegion.trim(), LIMITS.region),
    defaultPostalCode: clamp(body.defaultPostalCode.trim(), LIMITS.postal),
    defaultCountry: clamp(body.defaultCountry.trim(), LIMITS.country),
  };
}

export function validateCreateOrderInput(body: {
  customerEmail: string;
  customerName: string;
  lineItems: { menuItemId: number; name: string; quantity: number; unitPrice: number }[];
  addressLine1: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
}): void {
  assertEmailLike(body.customerEmail, "Customer email");
  const cn = body.customerName?.trim() ?? "";
  if (!cn || cn.length > LIMITS.name) throw new Error("Customer name is invalid.");

  if (!body.lineItems?.length) throw new Error("Cart has no line items.");
  for (const li of body.lineItems) {
    if (!Number.isFinite(li.menuItemId) || li.menuItemId < 1) throw new Error("Invalid cart line.");
    const nm = li.name?.trim() ?? "";
    if (!nm || nm.length > LIMITS.lineName) throw new Error("Invalid item name in cart.");
    if (!Number.isFinite(li.quantity) || li.quantity < 1) throw new Error("Invalid quantity.");
    if (!Number.isFinite(li.unitPrice) || li.unitPrice < 0.01) throw new Error("Invalid item price.");
  }

  const a1 = body.addressLine1?.trim() ?? "";
  if (!a1 || a1.length > LIMITS.address) throw new Error("Address line 1 is invalid.");

  const city = body.city?.trim() ?? "";
  const region = body.region?.trim() ?? "";
  const postal = body.postalCode?.trim() ?? "";
  const country = body.country?.trim() ?? "";
  if (!city || city.length > LIMITS.city) throw new Error("City is invalid.");
  if (!region || region.length > LIMITS.region) throw new Error("Region is invalid.");
  if (!postal || postal.length > LIMITS.postal) throw new Error("Postal code is invalid.");
  if (!country || country.length > LIMITS.country) throw new Error("Country is invalid.");
}
