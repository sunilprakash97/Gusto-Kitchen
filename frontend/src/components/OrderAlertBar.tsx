"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { fetchOrderDetail } from "@/lib/api";

const TRACK_KEY = "gusto-track-order";

export function OrderAlertBar() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = () => {
    if (pollRef.current != null) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.email || typeof window === "undefined") return;
    const id = sessionStorage.getItem(TRACK_KEY);
    if (!id) {
      setOpen(false);
      return;
    }
    setOrderId(id);
    setOpen(true);
    let cancelled = false;
    const tick = async () => {
      try {
        const o = await fetchOrderDetail(id, session.user!.email!);
        if (cancelled) return;
        const step = o.pendingSteps.find((s) => s.current);
        const label = step?.label ?? o.status.replaceAll("_", " ");
        setMessage(`Order ${id.slice(-6)} — ${label}`);
        if (o.status === "COMPLETE" || o.status === "EXPIRED") {
          sessionStorage.removeItem(TRACK_KEY);
          stopPolling();
          setOpen(false);
          setMessage(null);
          setOrderId(null);
        }
      } catch {
        if (!cancelled) setMessage("Order status unavailable — open Orders for details.");
      }
    };
    void tick();
    stopPolling();
    pollRef.current = setInterval(tick, 8000);
    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [status, session]);

  if (!open || !message || !orderId) return null;

  return (
    <div className="border-b border-amber-200/80 bg-gradient-to-r from-amber-50 via-orange-50/90 to-amber-50 px-4 py-3 text-center text-sm text-amber-950 shadow-sm shadow-amber-900/5">
      <span>{message}</span>
      <Link href={`/orders/${encodeURIComponent(orderId)}`} className="ml-3 font-semibold underline">
        View order
      </Link>
      <button
        type="button"
        onClick={() => {
          sessionStorage.removeItem(TRACK_KEY);
          stopPolling();
          setOpen(false);
          setMessage(null);
          setOrderId(null);
        }}
        className="ml-4 text-xs font-medium text-amber-800 hover:text-amber-950"
      >
        Dismiss
      </button>
    </div>
  );
}
