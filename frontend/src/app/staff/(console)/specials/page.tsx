"use client";

import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";

const StaffChefSpecialsPanel = dynamic(
  () => import("@/components/staff/StaffChefSpecialsPanel").then((m) => m.StaffChefSpecialsPanel),
  {
    loading: () => (
      <div className="flex min-h-[30vh] items-center justify-center rounded-2xl border border-stone-200 bg-white">
        <p className="text-sm text-stone-600">Loading specials…</p>
      </div>
    ),
  }
);

export default function StaffChefSpecialsPage() {
  const { status } = useSession();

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
        eyebrow="Merchandising"
        title="Chef's specials"
        description="Choose which dishes appear as today's picks on the storefront. Guests still order from the full menu."
      />
      <StaffChefSpecialsPanel />
    </div>
  );
}
