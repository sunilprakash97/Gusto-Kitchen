import { describe, expect, it } from "vitest";
import { isStaffSessionUser } from "@/lib/staff-access";
import { endOfDayUtc, startOfDayUtc } from "@/lib/staff-dates";
import { STAFF_ORDER_STATUS_OPTIONS } from "@/lib/staff-order-statuses";

describe("staff-access", () => {
  it("returns true for staff/admin flags", () => {
    expect(isStaffSessionUser({ isStaff: true })).toBe(true);
    expect(isStaffSessionUser({ isAdmin: true })).toBe(true);
    expect(isStaffSessionUser({ staffViaCredentials: true })).toBe(true);
    expect(isStaffSessionUser({ adminViaCredentials: true })).toBe(true);
  });

  it("returns false for missing or invalid shape", () => {
    expect(isStaffSessionUser(null)).toBe(false);
    expect(isStaffSessionUser("not-an-object")).toBe(false);
    expect(isStaffSessionUser({})).toBe(false);
  });
});

describe("staff-dates", () => {
  it("builds utc day boundaries from ymd date", () => {
    expect(startOfDayUtc("2026-04-07")).toBe("2026-04-07T00:00:00.000Z");
    expect(endOfDayUtc("2026-04-07")).toBe("2026-04-07T23:59:59.999Z");
  });
});

describe("staff-order-statuses", () => {
  it("includes canonical options in expected order", () => {
    expect(STAFF_ORDER_STATUS_OPTIONS).toEqual([
      "ALL",
      "PENDING_PAYMENT",
      "PAID",
      "KITCHEN_ACK",
      "PREPARING",
      "READY",
      "COMPLETE",
    ]);
  });
});
