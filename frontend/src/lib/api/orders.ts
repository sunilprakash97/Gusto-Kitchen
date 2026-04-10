import { validateCreateOrderInput } from "@/lib/validation";
import {
  CACHE_NO_STORE,
  backoffPlacementPoll,
  errorMessageFromHttpBody,
  gatewayBase,
  parseJsonText,
  requireApiEmail,
} from "./client";
import type { CreateOrderInput, OrderDetail, OrderPlacementStatus, OrderSummary } from "./models";

async function waitForOrderPlacement(placementId: string): Promise<{ orderId: string; status: string }> {
  const deadline = Date.now() + 120_000;
  let attempt = 0;
  while (Date.now() < deadline) {
    const st = await fetch(
      `${gatewayBase}/api/orders/placement/${encodeURIComponent(placementId)}`,
      CACHE_NO_STORE
    );
    const bodyText = await st.text();
    if (!st.ok) {
      throw new Error(errorMessageFromHttpBody(bodyText, "Could not check order placement"));
    }
    const data = parseJsonText<OrderPlacementStatus>(bodyText, "placement status");
    if (data.status === "READY" && data.orderId) {
      return { orderId: data.orderId, status: data.orderStatus ?? "PENDING_PAYMENT" };
    }
    if (data.status === "FAILED") {
      throw new Error(data.error ?? "Order placement failed");
    }
    await backoffPlacementPoll(attempt++);
  }
  throw new Error("Timed out waiting for order to be created");
}

export async function createOrder(body: CreateOrderInput): Promise<{ orderId: string; status: string }> {
  requireApiEmail(body.customerEmail);
  if (!Number.isFinite(body.amountCents) || body.amountCents < 1) {
    throw new Error("Order amount is invalid.");
  }
  validateCreateOrderInput(body);
  const res = await fetch(`${gatewayBase}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (res.status === 403) {
    throw new Error(errorMessageFromHttpBody(text, "Online ordering is closed"));
  }
  if (res.status !== 202) {
    throw new Error(errorMessageFromHttpBody(text, "Could not queue order"));
  }
  const queued = parseJsonText<{ placementId?: string; status?: string }>(text, "queue order");
  if (typeof queued.placementId !== "string" || !queued.placementId.trim()) {
    throw new Error("Invalid queue response from server");
  }
  return waitForOrderPlacement(queued.placementId);
}

export async function createPaymentIntent(
  amountCents: number,
  orderId: string
): Promise<{ clientSecret: string }> {
  const res = await fetch(`${gatewayBase}/api/payments/create-payment-intent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amountCents, orderId }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(errorMessageFromHttpBody(text, "Could not create payment"));
  }
  return parseJsonText<{ clientSecret: string }>(text, "payment intent");
}

export async function confirmOrderPayment(body: {
  orderId: string;
  paymentIntentId: string;
  customerEmail: string;
}): Promise<void> {
  if (!body.orderId?.trim() || !body.paymentIntentId?.trim()) {
    throw new Error("Missing order or payment reference.");
  }
  requireApiEmail(body.customerEmail);
  const res = await fetch(`${gatewayBase}/api/orders/${encodeURIComponent(body.orderId)}/confirm-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(errorMessageFromHttpBody(text, "Could not confirm payment"));
  }
}

export async function fetchOrders(email: string): Promise<OrderSummary[]> {
  const q = new URLSearchParams({ email: requireApiEmail(email) });
  const res = await fetch(`${gatewayBase}/api/orders?${q}`, CACHE_NO_STORE);
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, "Could not load orders"));
  return parseJsonText<OrderSummary[]>(text, "orders list");
}

export async function fetchOrderDetail(orderId: string, email: string): Promise<OrderDetail> {
  if (!orderId?.trim()) throw new Error("Order id is required.");
  const q = new URLSearchParams({ email: requireApiEmail(email) });
  const res = await fetch(`${gatewayBase}/api/orders/${encodeURIComponent(orderId)}?${q}`, CACHE_NO_STORE);
  const text = await res.text();
  if (!res.ok) throw new Error(errorMessageFromHttpBody(text, "Could not load order"));
  return parseJsonText<OrderDetail>(text, "order detail");
}
