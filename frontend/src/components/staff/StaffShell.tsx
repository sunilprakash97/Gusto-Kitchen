"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

const nav: { href: string; label: string; hint: string }[] = [
  { href: "/staff/stats", label: "Operations", hint: "Floor capacity & reservation stats" },
  { href: "/staff/orders", label: "Orders", hint: "List & status history" },
  {
    href: "/staff/reservations",
    label: "Reservations",
    hint: "All guest table bookings",
  },
  { href: "/staff/customers", label: "Users", hint: "Customers from orders" },
  { href: "/staff/menu", label: "Menu", hint: "Create & edit items" },
  {
    href: "/staff/specials",
    label: "Chef specials",
    hint: "Toggle today's featured dishes",
  },
];

function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StaffShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-stone-100">
      <div className="mx-auto flex max-w-[1600px]">
        {}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col border-r border-stone-800/80 bg-gradient-to-b from-stone-900 to-stone-950 text-stone-200 lg:flex">
          <div className="border-b border-stone-700/80 p-5">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-amber-400/90">Gusto</p>
            <p className="mt-1 font-serif text-lg font-semibold text-white">Staff</p>
            <p className="mt-2 text-xs leading-snug text-stone-400">Operations and catalog</p>
          </div>
          <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3">
            {nav.map((item) => {
              const active = isNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3 py-2.5 transition-colors ${
                    active
                      ? "bg-amber-500/15 text-white ring-1 ring-amber-400/35"
                      : "text-stone-300 hover:bg-stone-800 hover:text-white"
                  }`}
                >
                  <span className="block text-sm font-semibold">{item.label}</span>
                  <span className={`mt-0.5 block text-[11px] ${active ? "text-amber-200/80" : "text-stone-500"}`}>
                    {item.hint}
                  </span>
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-stone-700/80 p-4">
            <p className="truncate text-xs text-stone-500" title={session?.user?.email ?? undefined}>
              {session?.user?.email ?? "Signed in"}
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <Link
                href="/"
                className="rounded-lg border border-stone-600 bg-stone-800/50 px-3 py-2 text-center text-xs font-medium text-stone-200 hover:border-stone-500 hover:bg-stone-800"
              >
                View storefront
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="w-full rounded-lg px-3 py-2 text-center text-xs font-medium text-amber-200/90 hover:bg-stone-800 hover:text-amber-100"
              >
                Sign out
              </button>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="sticky top-14 z-10 border-b border-stone-800/80 bg-gradient-to-r from-stone-900 to-stone-950 px-3 py-3 shadow-sm lg:hidden">
            <p className="mb-2 px-1 text-[0.65rem] font-semibold uppercase tracking-widest text-amber-400">Staff</p>
            <nav className="flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {nav.map((item) => {
                const active = isNavActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-amber-500 text-stone-950"
                        : "border border-stone-600 bg-stone-800/80 text-stone-200"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <main className="min-w-0 flex-1 p-3 sm:p-6 lg:p-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
