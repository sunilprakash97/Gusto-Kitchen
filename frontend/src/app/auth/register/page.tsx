"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Suspense, useState } from "react";
import { registerWithEmail } from "@/lib/api";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl")?.startsWith("/") ? searchParams.get("callbackUrl")! : "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-balance font-serif text-3xl font-semibold text-stone-900">Join the table</h1>
      <p className="mt-2 text-sm text-pretty text-stone-600">
        Email and a password (8+ characters) open the door — or use Google on the sign-in page if you prefer the one-tap
        life.
      </p>
      <form
        className="mt-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setErr(null);
          setPending(true);
          try {
            await registerWithEmail({
              email: email.trim(),
              password,
              displayName: displayName.trim() || undefined,
            });
            const res = await signIn("customer-email", {
              email: email.trim(),
              password,
              callbackUrl,
              redirect: false,
            });
            setPending(false);
            if (!res?.ok || res.error) {
              setErr("Account created but sign-in failed. Try signing in manually.");
              return;
            }
            window.location.replace(`/auth/post-login?next=${encodeURIComponent(callbackUrl)}`);
          } catch (ex) {
            setPending(false);
            setErr(ex instanceof Error ? ex.message : "Registration failed.");
          }
        }}
      >
        <div>
          <label htmlFor="reg-name" className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Display name <span className="font-normal normal-case text-stone-400">(optional)</span>
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>
        <div>
          <label htmlFor="reg-email" className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            required
          />
        </div>
        <div>
          <label htmlFor="reg-pass" className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Password <span className="font-normal normal-case text-stone-400">(min 8 characters)</span>
          </label>
          <input
            id="reg-pass"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            required
          />
        </div>
        {err && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{err}</p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-full bg-stone-900 py-3 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
        >
          {pending ? "Creating account…" : "Register"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link
          href={`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-semibold text-amber-800 hover:underline"
        >
          Sign in
        </Link>
      </p>
      <p className="mt-4 text-center text-sm text-stone-500">
        <button type="button" onClick={() => router.push("/")} className="text-amber-800 hover:underline">
          ← Back to site
        </button>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-md px-4 py-12 text-stone-500 sm:px-6 sm:py-16">Loading…</p>}>
      <RegisterForm />
    </Suspense>
  );
}
