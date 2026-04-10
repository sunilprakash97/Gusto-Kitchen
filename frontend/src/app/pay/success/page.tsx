"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { PaySuccessShell } from "./success-shell";

const PaySuccessInner = dynamic(() => import("./PaySuccessInner"), {
  ssr: false,
  loading: () => (
    <PaySuccessShell footerClassName="no-print">
      <p className="mt-4 text-stone-600">Finishing up…</p>
    </PaySuccessShell>
  ),
});

export default function PaySuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-12 text-center text-stone-500 sm:px-6 sm:py-16">Loading…</div>
      }
    >
      <PaySuccessInner />
    </Suspense>
  );
}
