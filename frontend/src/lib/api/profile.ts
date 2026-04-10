import { validateProfilePayload, validateRegisterBody } from "@/lib/validation";
import {
  CACHE_NO_STORE,
  errorMessageFromHttpBody,
  gatewayBase,
  parseJsonText,
  requireApiEmail,
} from "./client";
import type { Profile } from "./models";

export async function fetchProfile(email: string): Promise<Profile> {
  const q = new URLSearchParams({ email: requireApiEmail(email) });
  const res = await fetch(`${gatewayBase}/api/profile?${q}`, CACHE_NO_STORE);
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, "Could not load profile"));
  return parseJsonText<Profile>(text, "profile");
}

export async function registerWithEmail(body: {
  email: string;
  password: string;
  displayName?: string;
}): Promise<void> {
  validateRegisterBody(body);
  const payload: { email: string; password: string; displayName?: string } = {
    email: body.email.trim(),
    password: body.password,
  };
  const dn = body.displayName?.trim();
  if (dn) payload.displayName = dn;
  const res = await fetch(`${gatewayBase}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, "Could not create account"));
}

export async function patchProfile(
  email: string,
  body: Omit<Profile, "email"> & { email: string }
): Promise<Profile> {
  requireApiEmail(email);
  const normalized = validateProfilePayload(body);
  const q = new URLSearchParams({ email: requireApiEmail(email) });
  if (normalized.email.toLowerCase() !== email.trim().toLowerCase()) {
    throw new Error("Profile email must match your signed-in account.");
  }
  const res = await fetch(`${gatewayBase}/api/profile?${q}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(normalized),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(errorMessageFromHttpBody(text, "Could not save profile"));
  }
  return parseJsonText<Profile>(text, "profile save");
}
