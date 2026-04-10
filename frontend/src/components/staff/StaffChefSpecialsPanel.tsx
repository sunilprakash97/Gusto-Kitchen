"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { fetchStaffMenu, patchStaffMenuItemChefSpecial, type MenuItem } from "@/lib/api";
import { isStaffSessionUser } from "@/lib/staff-access";

export function StaffChefSpecialsPanel() {
  const { data: session, status } = useSession();
  const staffReady = status === "authenticated" && isStaffSessionUser(session?.user);

  const [items, setItems] = useState<MenuItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!staffReady) return;
    setErr(null);
    const list = await fetchStaffMenu();
    setItems(list);
  }, [staffReady]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!staffReady) return;
      setErr(null);
      try {
        const list = await fetchStaffMenu();
        if (!cancelled) setItems(list);
      } catch (e: unknown) {
        if (!cancelled) setErr(e instanceof Error ? e.message : "Could not load menu");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [staffReady]);

  async function toggle(item: MenuItem, next: boolean) {
    if (!staffReady) return;
    setErr(null);
    setBusyId(item.id);
    try {
      await patchStaffMenuItemChefSpecial(item.id, next);
      await load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  const byCategory = items
    ? items.reduce<Record<string, MenuItem[]>>((acc, it) => {
        (acc[it.category] ??= []).push(it);
        return acc;
      }, {})
    : {};
  const categories = Object.keys(byCategory).sort((a, b) => a.localeCompare(b));
  const chefSpecialCount = items?.filter((i) => i.chefSpecial).length ?? 0;
  const maxChefSpecials = 3;
  const atChefSpecialLimit = chefSpecialCount >= maxChefSpecials;

  if (!staffReady) {
    return <p className="text-sm text-stone-600">Sign in as staff to edit chef specials.</p>;
  }

  return (
    <div className="space-y-6">
      {err && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-stone-900">Today&apos;s chef picks</h3>
            <p className="mt-1 text-sm text-stone-600">
              Up to <strong>{maxChefSpecials}</strong> dishes at a time — they appear on the home page and menu spotlight.
              {atChefSpecialLimit ? (
                <span className="mt-1 block font-medium text-amber-900">
                  Limit reached. Turn one off before enabling another.
                </span>
              ) : (
                <span className="mt-1 block text-stone-500">
                  {chefSpecialCount} of {maxChefSpecials} selected.
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={busyId != null}
            className="shrink-0 rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {!items ? (
        <p className="text-sm text-stone-500">Loading…</p>
      ) : categories.length === 0 ? (
        <p className="text-sm text-stone-500">No menu items yet.</p>
      ) : (
        <div className="space-y-10">
          {categories.map((cat) => (
            <section key={cat}>
              <h4 className="border-b border-stone-200 pb-2 font-semibold text-stone-900">{cat}</h4>
              <ul className="mt-4 divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white">
                {byCategory[cat].map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-5">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-stone-900">{item.name}</p>
                      <p className="text-xs text-stone-500">#{item.id}</p>
                    </div>
                    <label className="flex shrink-0 cursor-pointer items-center gap-3 text-sm font-medium text-stone-800">
                      <span className="text-stone-500">Chef special</span>
                      <input
                        type="checkbox"
                        checked={Boolean(item.chefSpecial)}
                        disabled={busyId === item.id || (!item.chefSpecial && atChefSpecialLimit)}
                        onChange={(e) => void toggle(item, e.target.checked)}
                        className="h-5 w-5 rounded border-stone-400 text-amber-700 focus:ring-amber-600 disabled:opacity-50"
                      />
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
