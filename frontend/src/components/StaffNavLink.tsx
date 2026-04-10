"use client";

import Link from "next/link";
import type { MouseEventHandler } from "react";
import { useSession } from "next-auth/react";

type StaffNavLinkProps = {
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

export function StaffNavLink({ onClick }: StaffNavLinkProps) {
  const { data } = useSession();
  if (!data?.user?.isStaff && !data?.user?.isAdmin) return null;
  return (
    <Link
      href="/staff/stats"
      onClick={onClick}
      className="rounded-md bg-amber-100 px-2 py-0.5 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-200"
      title="Open staff dashboard"
    >
      Staff
    </Link>
  );
}
