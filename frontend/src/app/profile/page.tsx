"use client";

import { FormEvent, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { fetchProfile, patchProfile } from "@/lib/api";

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [postal, setPostal] = useState("");
  const [country, setCountry] = useState("");

  useEffect(() => {
    const email = session?.user?.email;
    if (!email) return;
    setErr(null);
    fetchProfile(email)
      .then((p) => {
        setDisplayName(p.displayName || session.user?.name || "");
        setPhone(p.phone);
        setLine1(p.defaultAddressLine1);
        setLine2(p.defaultAddressLine2);
        setCity(p.defaultCity);
        setRegion(p.defaultRegion);
        setPostal(p.defaultPostalCode);
        setCountry(p.defaultCountry || "US");
      })
      .catch((e: unknown) => {
        const hint =
          typeof e === "object" && e !== null && "message" in e && typeof (e as Error).message === "string"
            ? (e as Error).message
            : "Network error";
        setErr(
          `${hint}. Locally: start Mongo, Kafka, and the Java services (gateway on port 8070). The browser uses same-origin /api/gateway, which Next proxies to the gateway.`
        );
      });
  }, [session?.user?.email, session?.user?.name]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setSaved(false);
    const email = session?.user?.email;
    if (!email) return;
    try {
      await patchProfile(email, {
        email,
        displayName,
        phone,
        defaultAddressLine1: line1,
        defaultAddressLine2: line2,
        defaultCity: city,
        defaultRegion: region,
        defaultPostalCode: postal,
        defaultCountry: country,
      });
      setSaved(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed");
    }
  }

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="h-10 w-40 animate-pulse rounded-lg bg-stone-200/80" />
      </div>
    );
  }

  if (!session?.user?.email) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <h1 className="font-serif text-3xl font-semibold text-stone-900">Profile</h1>
        <p className="mt-4 text-pretty text-stone-600">Sign in — we&apos;ll remember the boring bits so you don&apos;t have to.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800/80">Your account</p>
      <h1 className="mt-2 text-balance font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">Profile</h1>
      <p className="mt-4 text-pretty text-stone-600">
        Save your details once; next time we grease the skids at checkout.
      </p>
      {saved && (
        <p className="mt-6 rounded-xl border border-emerald-200/80 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Profile saved — you&apos;re all set.
        </p>
      )}
      {err && (
        <p className="mt-6 rounded-xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-900">{err}</p>
      )}
      <form
        onSubmit={onSubmit}
        className="mt-8 space-y-4 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm sm:p-8"
      >
        <p className="text-sm text-stone-500">Email (from Google): {session.user.email}</p>
        <label className="block">
          <span className="text-sm font-medium text-stone-700">Display name</span>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-stone-700">Phone</span>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-stone-700">Default address line 1</span>
          <input
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-stone-700">Line 2</span>
          <input
            value={line2}
            onChange={(e) => setLine2(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-stone-700">City</span>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-stone-700">Region</span>
            <input
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-stone-700">Postal</span>
            <input
              value={postal}
              onChange={(e) => setPostal(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-stone-700">Country</span>
            <input
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
            />
          </label>
        </div>
        <button
          type="submit"
          className="rounded-full bg-gradient-to-br from-stone-900 to-stone-800 px-8 py-3 text-sm font-semibold text-white shadow-md hover:from-stone-800 hover:to-stone-700"
        >
          Save profile
        </button>
      </form>
    </div>
  );
}
