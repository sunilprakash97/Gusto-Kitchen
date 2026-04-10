"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { StaffNavLink } from "@/components/StaffNavLink";
import { AuthNav } from "@/components/AuthNav";
import { CartNavLink } from "@/components/CartNavLink";

const links = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/menu", label: "Menu", icon: MenuIcon },
  { href: "/reserve", label: "Reserve", icon: ReserveIcon },
] as const;

function HomeIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M3 11.5L12 4l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 10.5V20h12v-9.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 7h16M7 12h13M10 17h10" strokeLinecap="round" />
    </svg>
  );
}

function ReserveIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3v4M16 3v4M4 10h16" strokeLinecap="round" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="9" cy="19" r="1.5" />
      <circle cx="17" cy="19" r="1.5" />
      <path d="M3 5h2l2.2 10.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.5L21 8H7.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const linkStyles =
    "rounded-lg px-2 py-2 text-[15px] font-medium transition-colors hover:bg-amber-50 hover:text-amber-900 md:px-1 md:py-1 md:text-sm lg:text-base";

  return (
    <header className="no-print relative sticky top-0 z-50 border-b border-stone-200/70 bg-white/85 shadow-[0_1px_0_rgba(28,25,23,0.04)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
        <Link
          href="/"
          className="group min-w-0 shrink font-serif text-lg leading-tight tracking-tight text-stone-900 sm:text-xl md:text-2xl"
        >
          <span className="transition-colors group-hover:text-amber-950">Gusto</span>{" "}
          <span className="bg-gradient-to-r from-amber-700 to-orange-700 bg-clip-text font-semibold text-transparent">
            Kitchen
          </span>
        </Link>

        {}
        <div className="hidden min-w-0 flex-1 items-center justify-end gap-3 lg:flex lg:gap-5">
          <nav
            className="flex min-w-0 flex-nowrap items-center justify-end gap-x-2 text-stone-600 md:gap-x-3 lg:gap-x-4"
            aria-label="Main"
          >
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`${linkStyles} inline-flex shrink-0 items-center gap-1.5 text-stone-600 hover:text-amber-900`}
              >
                <Icon />
                {label}
              </Link>
            ))}
            <span className="inline-flex shrink-0">
              <CartNavLink />
            </span>
            <span className="inline-flex shrink-0">
              <StaffNavLink />
            </span>
          </nav>
          <div className="hidden h-6 w-px shrink-0 bg-stone-200 sm:block" aria-hidden />
          <div className="shrink-0">
            <AuthNav />
          </div>
        </div>

        {}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:hidden">
          <CartNavLink />
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200/90 bg-white text-stone-800 shadow-sm transition hover:border-amber-200 hover:bg-amber-50/80"
            aria-expanded={mobileOpen}
            aria-controls={panelId}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>
          <div className="min-w-0 max-w-[min(42vw,11rem)] sm:max-w-[13rem]">
            <AuthNav />
          </div>
        </div>
      </div>

      {mobileOpen ? (
        <>
          <button
            type="button"
            className="fixed inset-x-0 bottom-0 top-14 z-40 bg-stone-900/25 sm:top-16 lg:hidden"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <div
            id={panelId}
            className="absolute left-0 right-0 top-full z-50 border-b border-stone-200 bg-white shadow-lg shadow-stone-900/10 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
          >
            <nav className="mx-auto flex max-w-6xl flex-col gap-0.5 px-4 py-3 sm:px-6" aria-label="Main">
              {links.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`${linkStyles} inline-flex items-center gap-1.5 ${pathname === href ? "bg-amber-50 text-amber-950" : "text-stone-800"}`}
                >
                  <Icon />
                  {label}
                </Link>
              ))}
              <Link
                href="/cart"
                onClick={() => setMobileOpen(false)}
                className={`${linkStyles} inline-flex items-center gap-1.5 text-stone-800 ${pathname === "/cart" ? "bg-amber-50 text-amber-950" : ""}`}
              >
                <CartIcon />
                Cart
              </Link>
              <span className="block pt-1">
                <StaffNavLink onClick={() => setMobileOpen(false)} />
              </span>
            </nav>
          </div>
        </>
      ) : null}
    </header>
  );
}
