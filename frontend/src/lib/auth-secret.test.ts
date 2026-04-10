import { afterEach, describe, expect, it } from "vitest";
import { getAuthSecret } from "@/lib/auth-secret";

const originalAuthSecret = process.env.AUTH_SECRET;
const originalNextAuthSecret = process.env.NEXTAUTH_SECRET;

describe("getAuthSecret", () => {
  afterEach(() => {
    if (originalAuthSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = originalAuthSecret;

    if (originalNextAuthSecret === undefined) delete process.env.NEXTAUTH_SECRET;
    else process.env.NEXTAUTH_SECRET = originalNextAuthSecret;
  });

  it("returns AUTH_SECRET when present", () => {
    process.env.AUTH_SECRET = "  auth-value  ";
    process.env.NEXTAUTH_SECRET = "legacy-value";
    expect(getAuthSecret()).toBe("auth-value");
  });

  it("falls back to NEXTAUTH_SECRET when AUTH_SECRET missing", () => {
    delete process.env.AUTH_SECRET;
    process.env.NEXTAUTH_SECRET = "  legacy-value  ";
    expect(getAuthSecret()).toBe("legacy-value");
  });

  it("returns undefined when both values are missing or blank", () => {
    process.env.AUTH_SECRET = "   ";
    process.env.NEXTAUTH_SECRET = "";
    expect(getAuthSecret()).toBeUndefined();
  });
});
