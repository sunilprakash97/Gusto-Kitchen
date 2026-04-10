"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";

export function StaffHomeCta() {
  const { data, status } = useSession();
  if (status !== "authenticated" || (!data?.user?.isStaff && !data?.user?.isAdmin)) {
    return null;
  }

  return (
    <div className="border-b border-amber-200/80 bg-amber-50 px-4 py-3 sm:px-6 sm:py-4">
      <div className="mx-auto flex max-w-5xl min-w-0 flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-amber-950">
          <span className="font-semibold">Staff signed in.</span> All orders, users, and menu tools are under{" "}
          <span className="font-mono text-xs">/staff</span> — not on this home page.
        </p>
        <Link
          href="/staff/orders"
          className="shrink-0 rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
        >
          Open staff orders
        </Link>
      </div>
    </div>
  );
}
