"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import type { StripePaymentElementOptions } from "@stripe/stripe-js";
import { useCart } from "@/context/CartContext";
import {
  createOrder,
  createPaymentIntent,
  fetchProfile,
  fetchVenueStatus,
  type CreateOrderInput,
  type VenuePublicStatus,
} from "@/lib/api";
import { isOnlineOrderingAllowedNow, nextServiceOpenPhrase } from "@/lib/restaurantHours";

const CHECKOUT_LAYOUT =
  "grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start lg:gap-10 xl:gap-12";

const PAYMENT_ELEMENT_OPTIONS = {
  fields: {
    billingDetails: {
      name: "never",
      email: "never",
      phone: "never",
      address: "never",
    },
  },
  wallets: {
    applePay: "never",
    googlePay: "never",
    link: "never",
  },
} satisfies StripePaymentElementOptions;

type CheckoutBillingSnapshot = {
  line1: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  
  phone: string;
};

function CheckoutForm({ orderId, billing }: { orderId: string; billing: CheckoutBillingSnapshot }) {
  const stripe = useStripe();
  const elements = useElements();
  const { data: session } = useSession();
  const [status, setStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    const email = session?.user?.email?.trim();
    const name = session?.user?.name?.trim() || email || "Guest";
    if (!email) {
      setStatus("Your session is missing an email. Sign in again and retry.");
      return;
    }
    setStatus(null);
    setSubmitting(true);
    const returnUrl = `${window.location.origin}/pay/success?orderId=${encodeURIComponent(orderId)}`;
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: returnUrl,
        payment_method_data: {
          billing_details: {
            name,
            email,
            phone: billing.phone.trim(),
            address: {
              line1: billing.line1,
              city: billing.city,
              state: billing.region,
              postal_code: billing.postalCode,
              country: billing.country,
            },
          },
        },
      },
    });
    if (error) {
      setStatus(error.message ?? "Payment could not complete.");
    }
    setSubmitting(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-md shadow-stone-900/5">
        <PaymentElement options={PAYMENT_ELEMENT_OPTIONS} />
      </div>
      {status && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{status}</p>
      )}
      <button
        type="submit"
        disabled={!stripe || submitting}
        className="w-full rounded-full bg-stone-900 py-3 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
      >
        {submitting ? "Processing…" : "Pay now"}
      </button>
    </form>
  );
}

function CartReadOnlySummary() {
  const { lines, totalCents, hydrated } = useCart();

  if (!hydrated || lines.length === 0) return null;

  const totalUsd = (totalCents / 100).toFixed(2);

  return (
    <div className="rounded-2xl border border-stone-200/90 bg-gradient-to-b from-white to-stone-50/80 p-6 shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h2 className="font-serif text-lg font-semibold text-stone-900">Order summary</h2>
        <Link
          href="/cart"
          className="text-sm font-semibold text-amber-800 underline-offset-2 hover:underline"
        >
          Edit cart
        </Link>
      </div>
      <ul className="mt-4 space-y-3 text-sm">
        {lines.map(({ item, quantity }) => (
          <li key={item.id} className="flex justify-between gap-4 text-stone-700">
            <span className="min-w-0 break-words pr-2">
              {quantity}× {item.name}
            </span>
            <span className="shrink-0 tabular-nums">${(item.price * quantity).toFixed(2)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 border-t border-stone-200 pt-4 font-semibold text-stone-900">
        Total <span className="tabular-nums">${totalUsd}</span>
      </p>
    </div>
  );
}

export function PayCheckout() {
  const { data: session } = useSession();
  const { lines, totalCents, hydrated } = useCart();
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [publishableKeyLoading, setPublishableKeyLoading] = useState(true);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingIntent, setLoadingIntent] = useState(false);
  const [alertInfo, setAlertInfo] = useState<string | null>(null);
  const [venue, setVenue] = useState<VenuePublicStatus | null>(null);

  const [addr1, setAddr1] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [postal, setPostal] = useState("");
  const [country, setCountry] = useState("US");
  const [phone, setPhone] = useState("");
  const prepareGeneration = useRef(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/stripe/config")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { publishableKey?: string }) => {
        if (!cancelled) {
          const k = typeof d.publishableKey === "string" ? d.publishableKey.trim() : "";
          setPublishableKey(k.length > 0 ? k : null);
        }
      })
      .catch(() => {
        if (!cancelled) setPublishableKey(null);
      })
      .finally(() => {
        if (!cancelled) setPublishableKeyLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stripePromise = useMemo(
    () => (publishableKey ? loadStripe(publishableKey) : null),
    [publishableKey]
  );

  useEffect(() => {
    fetchVenueStatus()
      .then(setVenue)
      .catch(() => setVenue(null));
  }, []);

  const onlineOpen = venue === null ? null : isOnlineOrderingAllowedNow(venue);

  function onlineOrderingClosedMessage(v: VenuePublicStatus): string {
    if (!v.onlineOrdersOpen) return "Online orders are temporarily closed.";
    return `We are currently closed. Online ordering resumes ${nextServiceOpenPhrase(
      new Date(),
      v.serviceOpensAt,
      v.serviceClosesAt
    )}.`;
  }

  useEffect(() => {
    const email = session?.user?.email;
    if (!email) return;
    let cancelled = false;
    fetchProfile(email)
      .then((p) => {
        if (cancelled) return;
        if (p.defaultAddressLine1) setAddr1(p.defaultAddressLine1);
        if (p.defaultCity) setCity(p.defaultCity);
        if (p.defaultRegion) setRegion(p.defaultRegion);
        if (p.defaultPostalCode) setPostal(p.defaultPostalCode);
        if (p.defaultCountry) setCountry(p.defaultCountry);
        if (p.phone?.trim()) setPhone(p.phone.trim());
      })
      .catch(() => {
        
      });
    return () => {
      cancelled = true;
    };
  }, [session?.user?.email]);

  useEffect(() => {
    setOrderId(null);
    setClientSecret(null);
  }, [totalCents, lines]);

  if (!hydrated) {
    return <p className="text-stone-500">Loading…</p>;
  }

  if (publishableKeyLoading) {
    return (
      <div className={CHECKOUT_LAYOUT}>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <CartReadOnlySummary />
        </div>
        <div className="min-w-0">
          <p className="text-stone-500">Loading payment configuration…</p>
        </div>
      </div>
    );
  }

  if (!publishableKey) {
    return (
      <div className={CHECKOUT_LAYOUT}>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <CartReadOnlySummary />
        </div>
        <div className="min-w-0">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
          <p className="font-medium">Stripe publishable key missing</p>
          <p className="mt-2 text-sm">
            Add <code className="rounded bg-amber-100/80 px-1">STRIPE_PUBLISHABLE_KEY</code> (or{" "}
            <code className="rounded bg-amber-100/80 px-1">NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code>) with
            your <span className="font-mono">pk_test_…</span> value from the{" "}
            <a
              href="https://dashboard.stripe.com/test/apikeys"
              className="font-semibold underline"
              target="_blank"
              rel="noreferrer"
            >
              Stripe Dashboard
            </a>
            , then restart <code className="rounded bg-amber-100/80 px-1">npm run dev</code>. Match the
            account with <code className="rounded bg-amber-100/80 px-1">STRIPE_SECRET_KEY</code> on the Java
            API. If you use host env, remove any empty{" "}
            <code className="rounded bg-amber-100/80 px-1">STRIPE_PUBLISHABLE_KEY=</code> lines from{" "}
            <code className="rounded bg-amber-100/80 px-1">.env.local</code> — they override the host.
          </p>
        </div>
        </div>
      </div>
    );
  }

  if (!session?.user?.email) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
        Sign in with Google to check out — we need your email for the order receipt and tracking.
      </p>
    );
  }

  if (onlineOpen === false) {
    return (
      <div className="rounded-2xl border border-amber-200/90 bg-amber-50/90 p-8 text-center shadow-md">
        <p className="font-medium text-amber-950">Online ordering is closed at the moment.</p>
        <p className="mt-2 text-sm text-amber-900/90">Please try again later or visit the restaurant.</p>
        <Link href="/cart" className="mt-6 inline-block text-sm font-semibold text-amber-900 underline">
          Back to cart
        </Link>
      </div>
    );
  }

  if (lines.length === 0 || totalCents < 50) {
    return (
      <div className="rounded-2xl border border-stone-200/90 bg-white p-8 text-center shadow-md">
        <p className="text-stone-600">
          {lines.length === 0
            ? "Your cart is empty. Add dishes from the menu, then check out from the cart page."
            : "Minimum payment is $0.50. Add more items in your cart."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/menu"
            className="inline-flex rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 hover:border-stone-400"
          >
            Menu
          </Link>
          <Link
            href="/cart"
            className="inline-flex rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-800"
          >
            Cart
          </Link>
        </div>
      </div>
    );
  }

  async function prepareIntent() {
    setError(null);
    setAlertInfo(null);
    const sess = session;
    if (!sess?.user?.email) {
      setError("Sign in to continue.");
      return;
    }
    if (!addr1.trim() || !city.trim() || !region.trim() || !postal.trim() || !country.trim()) {
      setError("Please complete all required address fields.");
      return;
    }
    if (!phone.trim()) {
      setError("Phone is required — the card form does not collect it, and Stripe needs it at payment time.");
      return;
    }
    const email = sess.user.email;
    const name = sess.user.name ?? "Guest";
    const payload: CreateOrderInput = {
      customerEmail: email,
      customerName: name,
      amountCents: totalCents,
      lineItems: lines.map(({ item, quantity }) => ({
        menuItemId: item.id,
        name: item.name,
        quantity,
        unitPrice: item.price,
      })),
      addressLine1: addr1.trim(),
      city: city.trim(),
      region: region.trim(),
      postalCode: postal.trim(),
      country: country.trim(),
    };
    const gen = ++prepareGeneration.current;
    setLoadingIntent(true);
    try {
      
      let liveVenue: VenuePublicStatus | null = null;
      try {
        liveVenue = await fetchVenueStatus();
      } catch {
        liveVenue = null;
      }
      if (liveVenue && !isOnlineOrderingAllowedNow(liveVenue)) {
        setVenue(liveVenue);
        setError(onlineOrderingClosedMessage(liveVenue));
        return;
      }

      const { orderId: oid } = await createOrder(payload);
      if (gen !== prepareGeneration.current) return;
      setOrderId(oid);
      setAlertInfo("Order confirmed. Continue to pay securely.");
      const { clientSecret: secret } = await createPaymentIntent(totalCents, oid);
      if (gen !== prepareGeneration.current) return;
      setClientSecret(secret);
    } catch (err) {
      if (gen === prepareGeneration.current) {
        setError(err instanceof Error ? err.message : "Could not start checkout.");
      }
    } finally {
      if (gen === prepareGeneration.current) setLoadingIntent(false);
    }
  }

  return (
    <div className={CHECKOUT_LAYOUT}>
      <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <CartReadOnlySummary />
      </div>

      <div className="min-w-0">
        {!clientSecret ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-md">
              <h2 className="font-serif text-lg font-semibold text-stone-900">Delivery / contact address</h2>
              <p className="mt-1 text-sm text-stone-600">
                We use this for your receipt and pickup coordination. Saved profile defaults load automatically
                when available.
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-sm font-medium text-stone-700">Address line 1 *</span>
                  <input
                    required
                    value={addr1}
                    onChange={(e) => setAddr1(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none ring-amber-500/30 focus:ring-2"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-stone-700">City *</span>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none ring-amber-500/30 focus:ring-2"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-stone-700">State / region *</span>
                  <input
                    required
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none ring-amber-500/30 focus:ring-2"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-stone-700">Postal code *</span>
                  <input
                    required
                    value={postal}
                    onChange={(e) => setPostal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none ring-amber-500/30 focus:ring-2"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-stone-700">Country *</span>
                  <input
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none ring-amber-500/30 focus:ring-2"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-sm font-medium text-stone-700">Phone *</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    placeholder="E.g. +14155552671"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none ring-amber-500/30 focus:ring-2"
                  />
                  <span className="mt-1 block text-xs text-stone-500">
                    Required because billing phone is hidden on the card step; sent to Stripe at confirm time.
                  </span>
                </label>
              </div>
            </div>

            {alertInfo && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                {alertInfo}
              </p>
            )}
            <p className="text-sm text-stone-600">
              In test mode you can use: <span className="font-mono text-stone-800">4242 4242 4242 4242</span>.
            </p>
            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
            )}
            <button
              type="button"
              onClick={prepareIntent}
              disabled={loadingIntent}
              className="w-full rounded-full bg-stone-900 py-3 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60 lg:max-w-md xl:max-w-sm"
            >
              {loadingIntent ? "Starting…" : "Continue to card payment"}
            </button>
          </div>
        ) : (
          orderId &&
          stripePromise && (
            <Elements stripe={stripePromise} options={{ clientSecret }}>
              <CheckoutForm
                orderId={orderId}
                billing={{
                  line1: addr1.trim(),
                  city: city.trim(),
                  region: region.trim(),
                  postalCode: postal.trim(),
                  country: country.trim(),
                  phone: phone.trim(),
                }}
              />
            </Elements>
          )
        )}
      </div>
    </div>
  );
}
