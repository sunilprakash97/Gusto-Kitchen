import { describe, expect, it } from "vitest";
import {
  assertEmailLike,
  validateCreateOrderInput,
  validateProfilePayload,
  validateRegisterBody,
} from "@/lib/validation";

describe("assertEmailLike", () => {
  it("accepts valid email-like input", () => {
    expect(() => assertEmailLike("user@local")).not.toThrow();
  });

  it("rejects invalid email-like input", () => {
    expect(() => assertEmailLike("not-an-email")).toThrow("format is invalid");
  });

  it("rejects too-short email-like input", () => {
    expect(() => assertEmailLike("a@")).toThrow("length is invalid");
  });
});

describe("validateRegisterBody", () => {
  it("accepts valid registration body", () => {
    expect(() =>
      validateRegisterBody({
        email: "person@example.com",
        password: "longenoughpassword",
        displayName: "Jane Doe",
      }),
    ).not.toThrow();
  });

  it("rejects short password", () => {
    expect(() =>
      validateRegisterBody({
        email: "person@example.com",
        password: "short",
      }),
    ).toThrow("Password must be");
  });

  it("rejects too-long password", () => {
    expect(() =>
      validateRegisterBody({
        email: "person@example.com",
        password: "x".repeat(129),
      }),
    ).toThrow("Password must be");
  });

  it("rejects overly long display name", () => {
    expect(() =>
      validateRegisterBody({
        email: "person@example.com",
        password: "longenoughpassword",
        displayName: "n".repeat(121),
      }),
    ).toThrow("Display name is too long.");
  });
});

describe("validateProfilePayload", () => {
  it("trims and clamps profile fields", () => {
    const output = validateProfilePayload({
      email: " person@example.com ",
      displayName: ` ${"a".repeat(130)} `,
      phone: ` ${"1".repeat(60)} `,
      defaultAddressLine1: " 123 Main ",
      defaultAddressLine2: " Apt 4B ",
      defaultCity: " Test City ",
      defaultRegion: " Test Region ",
      defaultPostalCode: " 90210 ",
      defaultCountry: " US ",
    });

    expect(output.email).toBe("person@example.com");
    expect(output.displayName.length).toBe(120);
    expect(output.phone.length).toBe(40);
    expect(output.defaultAddressLine1).toBe("123 Main");
    expect(output.defaultCountry).toBe("US");
  });

  it("rejects invalid email in profile payload", () => {
    expect(() =>
      validateProfilePayload({
        email: "bad-email",
        displayName: "Name",
        phone: "123",
        defaultAddressLine1: "123 Main",
        defaultAddressLine2: "",
        defaultCity: "City",
        defaultRegion: "Region",
        defaultPostalCode: "12345",
        defaultCountry: "US",
      }),
    ).toThrow("format is invalid");
  });
});

describe("validateCreateOrderInput", () => {
  const validInput = {
    customerEmail: "buyer@example.com",
    customerName: "Buyer Name",
    lineItems: [{ menuItemId: 10, name: "Pizza", quantity: 2, unitPrice: 12.5 }],
    addressLine1: "123 Main St",
    city: "Austin",
    region: "TX",
    postalCode: "78701",
    country: "USA",
  };

  it("accepts valid order payload", () => {
    expect(() => validateCreateOrderInput(validInput)).not.toThrow();
  });

  it("rejects empty line items", () => {
    expect(() => validateCreateOrderInput({ ...validInput, lineItems: [] })).toThrow("Cart has no line items.");
  });

  it("rejects invalid quantity", () => {
    expect(() =>
      validateCreateOrderInput({
        ...validInput,
        lineItems: [{ menuItemId: 10, name: "Pizza", quantity: 0, unitPrice: 12.5 }],
      }),
    ).toThrow("Invalid quantity.");
  });

  it("rejects invalid cart line", () => {
    expect(() =>
      validateCreateOrderInput({
        ...validInput,
        lineItems: [{ menuItemId: 0, name: "Pizza", quantity: 1, unitPrice: 12.5 }],
      }),
    ).toThrow("Invalid cart line.");
  });

  it("rejects invalid item name", () => {
    expect(() =>
      validateCreateOrderInput({
        ...validInput,
        lineItems: [{ menuItemId: 10, name: "   ", quantity: 1, unitPrice: 12.5 }],
      }),
    ).toThrow("Invalid item name in cart.");
  });

  it("rejects invalid item price", () => {
    expect(() =>
      validateCreateOrderInput({
        ...validInput,
        lineItems: [{ menuItemId: 10, name: "Pizza", quantity: 1, unitPrice: 0 }],
      }),
    ).toThrow("Invalid item price.");
  });

  it("rejects invalid customer name", () => {
    expect(() => validateCreateOrderInput({ ...validInput, customerName: " " })).toThrow(
      "Customer name is invalid.",
    );
  });

  it("rejects invalid address fields", () => {
    expect(() => validateCreateOrderInput({ ...validInput, addressLine1: " " })).toThrow(
      "Address line 1 is invalid.",
    );
    expect(() => validateCreateOrderInput({ ...validInput, city: " " })).toThrow("City is invalid.");
    expect(() => validateCreateOrderInput({ ...validInput, region: " " })).toThrow("Region is invalid.");
    expect(() => validateCreateOrderInput({ ...validInput, postalCode: " " })).toThrow(
      "Postal code is invalid.",
    );
    expect(() => validateCreateOrderInput({ ...validInput, country: " " })).toThrow("Country is invalid.");
  });
});
