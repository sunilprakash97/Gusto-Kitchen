"use client";

import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";

const StaffMenuPanel = dynamic(
  () => import("@/components/staff/StaffMenuPanel").then((m) => m.StaffMenuPanel),
  {
    loading: () => (
      <div className="flex min-h-[30vh] items-center justify-center rounded-2xl border border-stone-200 bg-white">
        <p className="text-sm text-stone-600">Loading catalog…</p>
      </div>
    ),
  }
);

export default function StaffMenuPage() {
  const { data: session, status } = useSession();
  const email = session?.user?.email ?? "";

  if (status === "loading") {
    return (
      <div className="flex min-h-[30vh] items-center justify-center rounded-2xl border border-stone-200 bg-white">
        <p className="text-sm text-stone-600">Loading…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StaffPageHeader
        eyebrow="Catalog"
        title="Menu management"
        description="Create, update, or remove dishes. Changes apply to the public menu and new orders."
      />
      <StaffMenuPanel staffEmail={email} />
    </div>
  );
}
