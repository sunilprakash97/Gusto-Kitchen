"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useCart } from "@/context/CartContext";
import { fetchMenu, type MenuItem } from "@/lib/api";
import {
  getCurrentMealPeriod,
  mealPeriodLabel,
  menuCategorySectionId,
  menuItemAnchorId,
  type MealPeriod,
} from "@/lib/mealTime";

function MenuSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="h-10 w-48 animate-pulse rounded-lg bg-stone-200/80" />
      <div className="mt-4 h-4 max-w-md animate-pulse rounded bg-stone-200/60" />
      <div className="mt-10 flex gap-2 overflow-hidden">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-9 w-24 shrink-0 animate-pulse rounded-full bg-stone-200/70" />
        ))}
      </div>
      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-2xl border border-stone-100 bg-white/80" />
        ))}
      </div>
    </div>
  );
}

function MenuPageContent() {
  const searchParams = useSearchParams();
  const focusItemParam = searchParams.get("item");
  const { addItem, lines, setQuantity } = useCart();

  function quantityFor(id: number) {
    return lines.find((l) => l.item.id === id)?.quantity ?? 0;
  }

  const [items, setItems] = useState<MenuItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const [period, setPeriod] = useState<MealPeriod>(() => getCurrentMealPeriod());

  const load = useCallback(() => {
    setError(null);
    setLoading(true);
    fetchMenu()
      .then((data) => {
        setItems(data);
        setLoading(false);
      })
      .catch(() => {
        setError("We can’t load the menu right now. Check your connection and that the restaurant service is running.");
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const t = window.setInterval(() => setPeriod(getCurrentMealPeriod()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!focusItemParam || !items?.length) return;
    const id = Number(focusItemParam);
    if (!Number.isFinite(id)) return;
    const found = items.find((i) => i.id === id);
    if (!found) return;
    setHighlightId(id);
    const catId = menuCategorySectionId(found.category);
    const itemElId = menuItemAnchorId(id);
    requestAnimationFrame(() => {
      document.getElementById(catId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(() => {
        document.getElementById(itemElId)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 380);
    });
    const clear = window.setTimeout(() => setHighlightId(null), 5200);
    return () => window.clearTimeout(clear);
  }, [focusItemParam, items]);

  const byCategory = useMemo(() => {
    if (!items) return {};
    return items.reduce<Record<string, MenuItem[]>>((acc, item) => {
      (acc[item.category] ??= []).push(item);
      return acc;
    }, {});
  }, [items]);

  const sortedCategories = useMemo(() => Object.keys(byCategory).sort((a, b) => a.localeCompare(b)), [byCategory]);

  const { chefItems, nowItems } = useMemo(() => {
    if (!items?.length) {
      return { chefItems: [] as MenuItem[], nowItems: [] as MenuItem[] };
    }
    const chef = items.filter((i) => i.chefSpecial);
    const chefIds = new Set(chef.map((i) => i.id));
    const now = items
      .filter((i) => (i.mealPeriods ?? []).includes(period) && !chefIds.has(i.id))
      .slice(0, 3);
    return { chefItems: chef.slice(0, 3), nowItems: now };
  }, [items, period]);

  const scrollToCategory = useCallback((category: string) => {
    document.getElementById(menuCategorySectionId(category))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  
  function renderTeaserRow(item: MenuItem, badge?: string) {
    const q = quantityFor(item.id);
    const anchor = menuItemAnchorId(item.id);
    return (
      <li
        key={`teaser-${item.id}-${badge ?? "now"}`}
        className="flex min-w-[260px] max-w-[320px] shrink-0 flex-col rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:min-w-0 sm:max-w-none"
      >
        {badge ? (
          <p className="text-[10px] font-bold uppercase tracking-wide text-amber-800">{badge}</p>
        ) : null}
        <p className="mt-1 font-serif text-base font-semibold leading-snug text-stone-900">{item.name}</p>
        <p className="text-xs text-stone-500 line-clamp-2">{item.description}</p>
        <p className="mt-2 font-semibold tabular-nums text-stone-800">${item.price.toFixed(2)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {q > 0 ? (
            <div className="flex items-center rounded-full border border-stone-200 bg-stone-50 text-sm">
              <button type="button" className="px-2 py-1" aria-label="Decrease" onClick={() => setQuantity(item.id, q - 1)}>
                −
              </button>
              <span className="px-2 font-semibold tabular-nums">{q}</span>
              <button type="button" className="px-2 py-1" aria-label="Increase" onClick={() => addItem(item)}>
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addItem(item)}
              className="rounded-full bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              Add to cart
            </button>
          )}
          <a
            href={`#${anchor}`}
            className="rounded-full border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-amber-400"
          >
            Details ↓
          </a>
        </div>
      </li>
    );
  }

  function renderFullCard(item: MenuItem, optsM?: { badge?: string }) {
    const q = quantityFor(item.id);
    const ring = highlightId === item.id;
    return (
      <li
        key={item.id}
        id={menuItemAnchorId(item.id)}
        className={`group flex flex-col rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm transition hover:border-amber-200/60 hover:shadow-md hover:shadow-amber-950/5 sm:p-6 ${
          ring ? "ring-2 ring-amber-500 ring-offset-2 ring-offset-[#faf8f5]" : ""
        }`}
      >
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <div className="min-w-0">
              {optsM?.badge ? (
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">{optsM.badge}</p>
              ) : null}
              <h3 className="font-serif text-lg font-semibold leading-snug text-stone-900 sm:text-xl">{item.name}</h3>
            </div>
            <span className="w-fit shrink-0 rounded-lg bg-stone-100 px-2.5 py-1 text-sm font-semibold tabular-nums text-stone-800">
              ${item.price.toFixed(2)}
            </span>
          </div>
          <p className="flex-1 text-sm leading-relaxed text-stone-600">{item.description}</p>
        </div>
        <div className="mt-5 flex items-center justify-end border-t border-stone-100 pt-4">
          {q > 0 ? (
            <div
              className="flex items-center overflow-hidden rounded-full border border-stone-200 bg-stone-50/80 shadow-inner"
              aria-live="polite"
              aria-label={`${q} in cart for ${item.name}`}
            >
              <button
                type="button"
                className="px-4 py-2.5 text-lg font-medium text-stone-700 transition hover:bg-white"
                aria-label={`Remove one ${item.name} from cart`}
                onClick={() => setQuantity(item.id, q - 1)}
              >
                −
              </button>
              <span className="min-w-[2.5rem] border-x border-stone-200 py-2.5 text-center text-sm font-bold tabular-nums text-stone-900">
                {q}
              </span>
              <button
                type="button"
                className="px-4 py-2.5 text-lg font-medium text-stone-700 transition hover:bg-white"
                aria-label={`Add one ${item.name} to cart`}
                onClick={() => addItem(item)}
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addItem(item)}
              className="rounded-full bg-gradient-to-br from-stone-900 to-stone-800 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-stone-800 hover:to-stone-700"
            >
              Add to cart
            </button>
          )}
        </div>
      </li>
    );
  }

  if (loading && !items) {
    return <MenuSkeleton />;
  }

  if (error && !items) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-red-200/80 bg-red-50/90 p-6 shadow-sm">
          <p className="font-medium text-red-950">{error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-4 rounded-full bg-red-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!items || sortedCategories.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="text-stone-600">No dishes on the menu yet. Check back soon.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800/80">The board</p>
        <h1 className="mt-2 text-balance font-serif text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
          Eat with intention
        </h1>
        <p className="mt-4 text-base leading-relaxed text-stone-600 sm:text-lg">
          Freshly made, just for you — nothing hiding under a lamp. Drop dishes in your cart; we fire when you say go.
        </p>
      </div>

      {chefItems.length > 0 && (
        <section id="chefs-specials" className="mt-12 scroll-mt-28 sm:scroll-mt-36 md:scroll-mt-40">
          <div className="border-b border-amber-900/15 pb-4">
            <h2 className="font-serif text-2xl font-semibold text-stone-900 sm:text-3xl">Chef&apos;s spotlight</h2>
            <p className="mt-1 text-sm text-stone-600">Add from this rail or scroll to the full card in its chapter below.</p>
          </div>
          <ul className="mt-6 flex gap-4 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch] sm:grid sm:grid-cols-3 sm:overflow-visible">
            {chefItems.map((item) => renderTeaserRow(item, "Chef's pick"))}
          </ul>
        </section>
      )}

      {nowItems.length > 0 && (
        <section id="meal-period-picks" className="mt-12 scroll-mt-28 sm:scroll-mt-36 md:scroll-mt-40">
          <div className="border-b border-amber-900/15 pb-4">
            <h2 className="font-serif text-2xl font-semibold text-stone-900 sm:text-3xl">
              Made for {mealPeriodLabel(period)}
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              The day shifts; these picks ride with it — every dish still lives in its chapter below.
            </p>
          </div>
          <ul className="mt-6 flex gap-4 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch] sm:grid sm:grid-cols-3 sm:overflow-visible">
            {nowItems.map((item) => renderTeaserRow(item))}
          </ul>
        </section>
      )}

      <div className="sticky top-14 z-30 -mx-4 mt-14 border-b border-stone-200/60 bg-[#faf8f5]/90 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:top-16 sm:px-6">
        <p className="mb-2 text-xs font-medium text-stone-500">Jump to section</p>
        <div className="flex flex-wrap items-center gap-2">
          {chefItems.length > 0 && (
            <button
              type="button"
              onClick={() => document.getElementById("chefs-specials")?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="shrink-0 rounded-full border border-amber-300/80 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-950 shadow-sm"
            >
              Chef&apos;s specials
            </button>
          )}
          {nowItems.length > 0 && (
            <button
              type="button"
              onClick={() =>
                document.getElementById("meal-period-picks")?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="shrink-0 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 shadow-sm"
            >
              {mealPeriodLabel(period)}
            </button>
          )}
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch] [scrollbar-width:thin]">
            {sortedCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => scrollToCategory(cat)}
                className="shrink-0 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 shadow-sm transition hover:border-amber-300/80 hover:bg-amber-50/90 hover:text-amber-950"
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-12 space-y-16 sm:space-y-20">
        {sortedCategories.map((category) => (
          <section key={category} id={menuCategorySectionId(category)} className="scroll-mt-28 sm:scroll-mt-36 md:scroll-mt-40">
            <div className="flex flex-wrap items-end gap-4 border-b border-amber-900/15 pb-4">
              <h2 className="font-serif text-2xl font-semibold text-stone-900 sm:text-3xl">{category}</h2>
              <span className="text-sm text-stone-500">{byCategory[category].length} items</span>
            </div>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-2 lg:gap-5">
              {byCategory[category].map((item) =>
                renderFullCard(item, item.chefSpecial ? { badge: "Chef's pick" } : undefined)
              )}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <MenuPageContent />
    </Suspense>
  );
}
