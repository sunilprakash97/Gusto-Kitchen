"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useId, useRef, useState } from "react";

const accountLinks = [
  { href: "/profile", label: "My profile" },
  { href: "/orders", label: "Orders" },
  { href: "/reservations", label: "Reservations" },
] as const;

export function AuthNav() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const signInHref = `/auth/signin?callbackUrl=${encodeURIComponent(pathname || "/")}`;
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const inAccountSection = accountLinks.some(
    (i) => pathname === i.href || pathname.startsWith(`${i.href}/`)
  );

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (status === "loading") {
    return <span className="text-sm text-stone-400 sm:text-base">…</span>;
  }

  if (session?.user) {
    const display = session.user.name ?? session.user.email ?? "Account";
    return (
      <div ref={rootRef} className="relative flex min-w-0 items-center">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-haspopup="true"
          onClick={() => setOpen((v) => !v)}
          className={`flex max-w-full items-center gap-1 rounded-lg px-2 py-1 text-left text-sm font-medium transition-colors hover:bg-amber-50 hover:text-amber-900 sm:text-base ${
            inAccountSection ? "text-amber-900" : "text-stone-700"
          }`}
        >
          <span className="min-w-0 max-w-[10rem] truncate sm:max-w-[11rem]">{display}</span>
          <span className="shrink-0 text-stone-400" aria-hidden>
            {open ? "▴" : "▾"}
          </span>
        </button>
        {open ? (
          <div
            id={menuId}
            role="menu"
            aria-orientation="vertical"
            className="absolute right-0 top-full z-[60] mt-1 min-w-[12.5rem] rounded-lg border border-stone-200/90 bg-white py-1 shadow-lg shadow-stone-900/10"
          >
            {accountLinks.map(({ href, label }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={`block px-3 py-2 text-sm transition-colors hover:bg-amber-50 hover:text-amber-900 sm:text-base ${
                    active ? "bg-amber-50/80 font-medium text-amber-950" : "text-stone-700"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
            <div className="my-1 border-t border-stone-100" role="separator" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void signOut({ callbackUrl: "/" });
              }}
              className="block w-full px-3 py-2 text-left text-sm text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900 sm:text-base"
            >
              Sign out
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <Link
      href={signInHref}
      className="rounded-full bg-stone-900 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800 sm:text-base"
    >
      Sign in
    </Link>
  );
}
