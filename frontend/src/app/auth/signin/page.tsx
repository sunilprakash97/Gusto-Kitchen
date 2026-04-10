"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Suspense, useEffect, useState } from "react";
import { registerWithEmail } from "@/lib/api";

function postLoginHref(nextPath: string): string {
  return `/auth/post-login?next=${encodeURIComponent(nextPath)}`;
}

function SignInForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl")?.startsWith("/") ? searchParams.get("callbackUrl")! : "/";
  const staffMode = searchParams.get("staff") === "1";
  const staffCallbackUrl = callbackUrl.startsWith("/staff") ? callbackUrl : "/staff/stats";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [teamIdentifier, setTeamIdentifier] = useState("");
  const [teamPassword, setTeamPassword] = useState("");
  const [customerErr, setCustomerErr] = useState<string | null>(null);
  const [teamErr, setTeamErr] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [mode, setMode] = useState<"guest" | "team">(staffMode ? "team" : "guest");
  const [guestView, setGuestView] = useState<"signin" | "register">("signin");
  const [regDisplayName, setRegDisplayName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [registerErr, setRegisterErr] = useState<string | null>(null);

  useEffect(() => {
    if (staffMode) setMode("team");
  }, [staffMode]);

  const heroSub =
    mode === "guest"
      ? "Your cart, reservations, and favorites — one sign-in away. No fuss, just good food en route."
      : "Team — staff sign in with your work email and password; admins use the console username and password (same screen).";

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-stone-950">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-40%,rgba(217,119,6,0.35),transparent_50%),radial-gradient(ellipse_80%_60%_at_100%_100%,rgba(194,65,12,0.2),transparent_45%),radial-gradient(ellipse_60%_50%_at_0%_80%,rgba(120,113,108,0.25),transparent_40%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-40 top-24 h-96 w-96 rounded-full bg-amber-500/15 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-20 bottom-20 h-80 w-80 rounded-full bg-orange-600/20 blur-3xl"
        aria-hidden
      />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-10 sm:px-8 lg:flex-row lg:items-center lg:gap-16 lg:px-10 lg:py-16">
        <div className="flex flex-1 flex-col justify-center pb-8 pt-4 text-center lg:max-w-xl lg:pb-0 lg:pt-0 lg:text-left">
          <p className="inline-flex items-center justify-center gap-2 lg:justify-start">
            <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.8)]" />
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-amber-200/90">Gusto Kitchen</span>
          </p>
          <h1 className="mt-6 font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Welcome
            <span className="block bg-gradient-to-r from-amber-200 via-amber-100 to-orange-200 bg-clip-text text-transparent">
              back
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-stone-400 lg:mx-0 lg:text-lg">{heroSub}</p>
          <Link
            href="/"
            className="mt-8 hidden text-sm font-medium text-amber-200/80 underline-offset-4 transition hover:text-amber-100 hover:underline lg:inline"
          >
            ← Back to site
          </Link>
        </div>

        <div className="w-full shrink-0 lg:w-[420px] xl:w-[440px]">
          <div className="relative rounded-[1.75rem] border border-white/10 bg-white/[0.97] p-7 shadow-[0_25px_80px_-20px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.08)_inset] backdrop-blur-xl sm:p-8">
            <div className="absolute -top-px left-8 right-8 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-stone-500">Sign in</p>
            <p className="mt-2 text-sm text-stone-600">
              {mode === "guest"
                ? "Customers: Google or registered email. Team (staff and admin) use the Team tab."
                : "One form: work email + password for staff, or admin console username + password for admins."}
            </p>

            <div
              className="mt-5 flex flex-wrap gap-1 rounded-2xl bg-stone-100/90 p-1 ring-1 ring-stone-200/80 sm:flex-nowrap"
              role="tablist"
              aria-label="Sign-in type"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "guest"}
                onClick={() => {
                  setMode("guest");
                  setTeamErr(null);
                  setGuestView("signin");
                }}
                className={`relative flex min-h-[2.75rem] flex-1 items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                  mode === "guest"
                    ? "bg-white text-stone-900 shadow-md shadow-stone-900/10 ring-1 ring-stone-200/80"
                    : "text-stone-500 hover:text-stone-700"
                }`}
              >
                <span className="text-base leading-none" aria-hidden>
                  ✦
                </span>
                Guest
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "team"}
                onClick={() => {
                  setMode("team");
                  setCustomerErr(null);
                }}
                className={`relative flex min-h-[2.75rem] flex-1 items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                  mode === "team"
                    ? "bg-gradient-to-br from-amber-900 to-amber-800 text-white shadow-md shadow-amber-900/35 ring-1 ring-amber-700/50"
                    : "text-stone-500 hover:text-amber-900/90"
                }`}
              >
                <svg className="h-4 w-4 shrink-0 opacity-90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                Team
              </button>
            </div>

            <div className="mt-7 space-y-7" role="tabpanel">
              {mode === "guest" ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
                      {guestView === "signin" ? "Sign in" : "Create account"}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setGuestView(guestView === "signin" ? "register" : "signin");
                        setCustomerErr(null);
                        setRegisterErr(null);
                        setPending(null);
                      }}
                      className="text-sm font-semibold text-amber-800 underline-offset-4 transition hover:text-amber-900 hover:underline"
                    >
                      {guestView === "signin" ? "Create an account" : "I already have an account"}
                    </button>
                  </div>

                  {guestView === "signin" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void signIn("google", { callbackUrl: postLoginHref(callbackUrl) })}
                        className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl border border-stone-200/90 bg-white py-3.5 text-[15px] font-semibold text-stone-800 shadow-sm transition hover:border-stone-300 hover:shadow-md"
                      >
                        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden>
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          />
                        </svg>
                        Continue with Google
                      </button>

                      <div className="relative flex items-center gap-4">
                        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-stone-200" />
                        <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.2em] text-stone-400">
                          or email
                        </span>
                        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-stone-200" />
                      </div>

                      <form
                        className="space-y-4"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setCustomerErr(null);
                          setPending("email");
                          try {
                            const res = await signIn("customer-email", {
                              email: email.trim(),
                              password,
                              callbackUrl,
                              redirect: false,
                            });
                            setPending(null);
                            if (!res?.ok || res.error) {
                              setCustomerErr(
                                "Invalid email or password. If you use Google for this address, sign in with Google instead."
                              );
                              return;
                            }
                            window.location.replace(postLoginHref(callbackUrl));
                          } catch {
                            setPending(null);
                            setCustomerErr("Sign-in failed.");
                          }
                        }}
                      >
                        <div>
                          <label htmlFor="cemail" className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500">
                            Email
                          </label>
                          <input
                            id="cemail"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-stone-200/90 bg-stone-50/80 px-4 py-3 text-[15px] text-stone-900 placeholder:text-stone-400 shadow-sm outline-none transition focus:border-amber-500/80 focus:bg-white focus:ring-2 focus:ring-amber-500/25"
                            placeholder="you@example.com"
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="cpass" className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500">
                            Password
                          </label>
                          <input
                            id="cpass"
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-stone-200/90 bg-stone-50/80 px-4 py-3 text-[15px] text-stone-900 shadow-sm outline-none transition focus:border-amber-500/80 focus:bg-white focus:ring-2 focus:ring-amber-500/25"
                            required
                          />
                        </div>
                        {customerErr ? (
                          <p className="rounded-xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-800">
                            {customerErr}
                          </p>
                        ) : null}
                        <button
                          type="submit"
                          disabled={pending !== null}
                          className="w-full rounded-2xl bg-gradient-to-br from-stone-900 to-stone-800 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-stone-900/25 transition hover:from-stone-800 hover:to-stone-700 hover:shadow-xl disabled:opacity-60"
                        >
                          {pending === "email" ? "Signing in…" : "Sign in"}
                        </button>
                      </form>
                    </>
                  ) : (
                    <form
                      className="space-y-4"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setRegisterErr(null);
                        setPending("register");
                        try {
                          await registerWithEmail({
                            email: regEmail.trim(),
                            password: regPassword,
                            displayName: regDisplayName.trim() || undefined,
                          });
                          const res = await signIn("customer-email", {
                            email: regEmail.trim(),
                            password: regPassword,
                            callbackUrl,
                            redirect: false,
                          });
                          setPending(null);
                          if (!res?.ok || res.error) {
                            setRegisterErr("Account created but sign-in failed. Try signing in manually.");
                            return;
                          }
                          window.location.replace(postLoginHref(callbackUrl));
                        } catch (ex) {
                          setPending(null);
                          setRegisterErr(ex instanceof Error ? ex.message : "Registration failed.");
                        }
                      }}
                    >
                      <div>
                        <label htmlFor="reg-name" className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500">
                          Display name <span className="font-normal normal-case text-stone-400">(optional)</span>
                        </label>
                        <input
                          id="reg-name"
                          type="text"
                          autoComplete="name"
                          value={regDisplayName}
                          onChange={(e) => setRegDisplayName(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-stone-200/90 bg-stone-50/80 px-4 py-3 text-[15px] text-stone-900 shadow-sm outline-none transition focus:border-amber-500/80 focus:bg-white focus:ring-2 focus:ring-amber-500/25"
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-email" className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500">
                          Email
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          autoComplete="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-stone-200/90 bg-stone-50/80 px-4 py-3 text-[15px] text-stone-900 shadow-sm outline-none transition focus:border-amber-500/80 focus:bg-white focus:ring-2 focus:ring-amber-500/25"
                          placeholder="you@example.com"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-pass" className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500">
                          Password <span className="font-normal normal-case text-stone-400">(min 8 characters)</span>
                        </label>
                        <input
                          id="reg-pass"
                          type="password"
                          autoComplete="new-password"
                          minLength={8}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-stone-200/90 bg-stone-50/80 px-4 py-3 text-[15px] text-stone-900 shadow-sm outline-none transition focus:border-amber-500/80 focus:bg-white focus:ring-2 focus:ring-amber-500/25"
                          required
                        />
                      </div>
                      {registerErr ? (
                        <p className="rounded-xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-800">
                          {registerErr}
                        </p>
                      ) : null}
                      <button
                        type="submit"
                        disabled={pending !== null}
                        className="w-full rounded-2xl bg-gradient-to-br from-stone-900 to-stone-800 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-stone-900/25 transition hover:from-stone-800 hover:to-stone-700 hover:shadow-xl disabled:opacity-60"
                      >
                        {pending === "register" ? "Creating account…" : "Create account"}
                      </button>
                    </form>
                  )}
                </>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-stone-50/80 px-4 py-4 ring-1 ring-amber-900/10">
                    <p className="font-serif text-lg font-semibold text-amber-950">Team sign-in</p>
                    <p className="mt-1 text-sm leading-relaxed text-amber-900/85">
                      <strong className="font-semibold text-amber-950">Staff:</strong> work email and password (e.g.{" "}
                      <code className="rounded bg-amber-100/80 px-1 text-xs">staff1@gustoresto.com</code>).{" "}
                      <strong className="font-semibold text-amber-950">Admin:</strong> console username (e.g.{" "}
                      <code className="rounded bg-amber-100/80 px-1 text-xs">guestorestoadmin</code>) and password — not
                      Google.
                    </p>
                  </div>
                  <form
                    className="space-y-4"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setTeamErr(null);
                      const id = teamIdentifier.trim();
                      if (!id) {
                        setTeamErr("Enter your email or admin username.");
                        return;
                      }
                      setPending("team");
                      const useEmail = id.includes("@");
                      try {
                        const res = useEmail
                          ? await signIn("customer-email", {
                              email: id,
                              password: teamPassword,
                              callbackUrl: staffCallbackUrl,
                              redirect: false,
                            })
                          : await signIn("admin-credentials", {
                              username: id,
                              password: teamPassword,
                              callbackUrl: staffCallbackUrl,
                              redirect: false,
                            });
                        setPending(null);
                        if (!res?.ok || res.error) {
                          setTeamErr(
                            useEmail
                              ? "Invalid email or password, or this account is not staff."
                              : "Invalid admin username or password."
                          );
                          return;
                        }
                        window.location.replace(postLoginHref(staffCallbackUrl));
                      } catch {
                        setPending(null);
                        setTeamErr("Sign-in failed.");
                      }
                    }}
                  >
                    <div>
                      <label htmlFor="teamid" className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-600">
                        Email or username
                      </label>
                      <input
                        id="teamid"
                        type="text"
                        autoComplete="username"
                        value={teamIdentifier}
                        onChange={(e) => setTeamIdentifier(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-stone-200/90 bg-white px-4 py-3 text-[15px] text-stone-900 shadow-sm outline-none focus:border-amber-600/50 focus:ring-2 focus:ring-amber-500/20"
                        placeholder="staff1@gustoresto.com or guestorestoadmin"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="teampass" className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-600">
                        Password
                      </label>
                      <input
                        id="teampass"
                        type="password"
                        autoComplete="current-password"
                        value={teamPassword}
                        onChange={(e) => setTeamPassword(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-stone-200/90 bg-white px-4 py-3 text-[15px] text-stone-900 shadow-sm outline-none focus:border-amber-600/50 focus:ring-2 focus:ring-amber-500/20"
                        required
                      />
                    </div>
                    {teamErr ? (
                      <p className="rounded-xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-800">{teamErr}</p>
                    ) : null}
                    <button
                      type="submit"
                      disabled={pending !== null}
                      className="w-full rounded-2xl bg-gradient-to-br from-amber-900 to-amber-800 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-amber-900/30 transition hover:from-amber-800 hover:to-amber-900 disabled:opacity-60"
                    >
                      {pending === "team" ? "Signing in…" : "Sign in"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("guest");
                        setTeamErr(null);
                      }}
                      className="w-full py-1 text-center text-sm font-medium text-stone-500 underline-offset-4 transition hover:text-stone-800 hover:underline"
                    >
                      ← I&apos;m a guest
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>

          <p className="mt-8 text-center lg:hidden">
            <Link
              href="/"
              className="text-sm font-medium text-amber-200/90 underline-offset-4 hover:text-amber-100 hover:underline"
            >
              ← Back to site
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-stone-950 px-6">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-full bg-amber-500/30" />
            <p className="text-sm font-medium text-stone-500">Loading sign-in…</p>
          </div>
        </div>
      }
    >
      <SignInForm />
    </Suspense>
  );
}
