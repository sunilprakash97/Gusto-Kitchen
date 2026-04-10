"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { CART_STORAGE_KEY, useCart } from "@/context/CartContext";
import { confirmOrderPayment, fetchOrderDetail, type OrderDetail } from "@/lib/api";
import { PaySuccessShell } from "./success-shell";

const TRACK_KEY = "gusto-track-order";

function payConfirmStorageKey(orderId: string): string {
  return `gusto-pay-confirmed:${orderId}`;
}

export default function PaySuccessInner() {
  const { clearCart } = useCart();
  const { data: session, status: sessionStatus } = useSession();
  const searchParams = useSearchParams();
  const [confirmMsg, setConfirmMsg] = useState<string | null>(null);
  const [confirmErr, setConfirmErr] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<OrderDetail | null>(null);
  const [receiptLoadErr, setReceiptLoadErr] = useState<string | null>(null);

  useLayoutEffect(() => {
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      
    }
    clearCart();
  }, [clearCart]);

  useEffect(() => {
    const orderId = searchParams.get("orderId");
    const pi = searchParams.get("payment_intent");
    const redirectStatus = searchParams.get("redirect_status");

    if (!orderId || !pi) {
      setConfirmErr(
        "Missing order or payment info in the URL. If you paid successfully, open Orders — the order may still be recorded once the server confirms payment."
      );
      return;
    }

    const safeOrderId = orderId;
    const safePi = pi;

    if (redirectStatus === "failed" || redirectStatus === "canceled") {
      setConfirmErr("Payment was not completed. You can try again from your cart.");
      return;
    }

    if (sessionStatus === "loading") {
      return;
    }

    if (sessionStatus !== "authenticated" || !session?.user?.email) {
      setConfirmErr(
        "Sign in with the same Google account you used for checkout, then refresh this page — the app needs your email to confirm the payment with the server."
      );
      return;
    }

    const customerEmail = session.user.email;
    if (!customerEmail) return;

    let alreadyConfirmed = false;
    try {
      alreadyConfirmed = sessionStorage.getItem(payConfirmStorageKey(safeOrderId)) === safePi;
    } catch {
      
    }

    let cancelled = false;

    async function pullReceipt(msg: string) {
      if (!cancelled) {
        setConfirmMsg(msg);
        try {
          sessionStorage.setItem(TRACK_KEY, safeOrderId);
        } catch {
          
        }
      }
      try {
        const detail = await fetchOrderDetail(safeOrderId, customerEmail);
        if (!cancelled) setReceipt(detail);
      } catch {
        if (!cancelled) {
          setReceiptLoadErr(
            "Could not load the receipt panel — open Order history and select this order to see the full breakdown."
          );
        }
      }
    }

    (async () => {
      try {
        if (alreadyConfirmed) {
          await pullReceipt("Your order is already confirmed in this browser session. Receipt below.");
          return;
        }
        await confirmOrderPayment({
          orderId: safeOrderId,
          paymentIntentId: safePi,
          customerEmail,
        });
        try {
          sessionStorage.setItem(payConfirmStorageKey(safeOrderId), safePi);
        } catch {
          
        }
        await pullReceipt(
          "Your order is confirmed. Your receipt is below — you can print or save it as a PDF."
        );
      } catch (e) {
        if (!cancelled) {
          setConfirmErr(
            e instanceof Error
              ? `${e.message} If you completed payment, Stripe may still confirm the order via webhook — check Order history in a minute.`
              : "Could not confirm order with the server. If payment succeeded, check Order history shortly."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, sessionStatus, session?.user?.email]);

  return (
    <PaySuccessShell footerClassName="no-print">
      {sessionStatus === "loading" && (
        <p className="no-print mt-4 text-stone-600">Loading your session…</p>
      )}
      {confirmErr && (
        <p className="no-print mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {confirmErr}
        </p>
      )}
      {confirmMsg && (
        <p className="no-print mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {confirmMsg}
        </p>
      )}
      {receiptLoadErr && (
        <p className="no-print mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {receiptLoadErr}{" "}
          <Link href="/orders" className="font-semibold underline">
            Order history
          </Link>
        </p>
      )}
      {receipt && (
        <div
          id="gusto-receipt"
          className="mt-8 rounded-xl border border-stone-200 bg-white p-6 text-left shadow-sm print:rounded-none print:border-0 print:shadow-none"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-stone-900">Receipt</h2>
              <p className="mt-1 font-mono text-xs text-stone-500">{receipt.id}</p>
              <p className="mt-1 text-sm text-stone-600">
                {receipt.customerEmail} · {new Date(receipt.createdAt).toLocaleString()}
              </p>
              <p className="mt-2 text-sm text-stone-600">
                Status: <span className="font-medium capitalize">{receipt.status.replaceAll("_", " ")}</span>
              </p>
            </div>
            <button
              type="button"
              className="no-print shrink-0 rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-800 hover:border-stone-400"
              onClick={() => window.print()}
            >
              Print / save as PDF
            </button>
          </div>
          <div className="mt-6 border-t border-stone-100 pt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Items</h3>
            <ul className="mt-3 space-y-2 text-sm text-stone-800">
              {receipt.lineItems.map((l) => (
                <li key={`${l.menuItemId}-${l.name}`} className="flex justify-between gap-4">
                  <span>
                    {l.quantity}× {l.name}
                  </span>
                  <span className="tabular-nums">${(l.unitPrice * l.quantity).toFixed(2)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex justify-between border-t border-stone-100 pt-4 text-base font-semibold text-stone-900">
              <span>Total</span>
              <span className="tabular-nums">${(receipt.amountCents / 100).toFixed(2)}</span>
            </p>
          </div>
          <div className="mt-6 border-t border-stone-100 pt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Delivery / pickup</h3>
            <p className="mt-2 text-sm text-stone-700">
              {receipt.addressLine1}
              {receipt.addressLine2 ? (
                <>
                  <br />
                  {receipt.addressLine2}
                </>
              ) : null}
              <br />
              {receipt.city}, {receipt.region} {receipt.postalCode}
              <br />
              {receipt.country}
            </p>
          </div>
        </div>
      )}
      {!confirmMsg && !confirmErr && sessionStatus === "authenticated" && (
        <p className="no-print mt-4 text-stone-600">Confirming your order with the kitchen…</p>
      )}
    </PaySuccessShell>
  );
}
