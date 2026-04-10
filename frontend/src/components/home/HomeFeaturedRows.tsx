"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/context/CartContext";
import { fetchMenu, type MenuItem } from "@/lib/api";
import { getCurrentMealPeriod, type MealPeriod, mealPeriodLabel } from "@/lib/mealTime";

function categoryImage(category: string): string {
  const map: Record<string, string> = {
    Pizza: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80",
    Antipasti: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80",
    Pasta: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=80",
    Mains: "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=600&q=80",
    Seafood: "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=600&q=80",
    Salads: "https://images.unsplash.com/photo-1546793665-c74683f339c1?auto=format&fit=crop&w=600&q=80",
    Desserts: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=600&q=80",
    Beverages: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80",
    Brunch: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80",
    Sides: "https://images.unsplash.com/photo-1540420773420-3362872f4999?auto=format&fit=crop&w=600&q=80",
  };
  return map[category] ?? "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80";
}

export function HomeFeaturedRows() {
  const { addItem } = useCart();
  const [items, setItems] = useState<MenuItem[] | null>(null);
  const [period, setPeriod] = useState<MealPeriod>(() => getCurrentMealPeriod());

  useEffect(() => {
    fetchMenu()
      .then(setItems)
      .catch(() => setItems([]));
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setPeriod(getCurrentMealPeriod()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const { chefItems, nowItems } = useMemo(() => {
    if (!items?.length) {
      return { chefItems: [] as MenuItem[], nowItems: [] as MenuItem[] };
    }
    const chefItemsList = items.filter((i) => i.chefSpecial);
    const chefIds = new Set(chefItemsList.map((i) => i.id));
    const nowItemsList = items
      .filter((i) => (i.mealPeriods ?? []).includes(period) && !chefIds.has(i.id))
      .slice(0, 3);
    return {
      chefItems: chefItemsList.slice(0, 3),
      nowItems: nowItemsList,
    };
  }, [items, period]);

  if (!items) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-stone-200/70" />
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-stone-200/40" />
          ))}
        </div>
      </section>
    );
  }

  if (items.length === 0) return null;

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800/80">Chef&apos;s line</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-stone-900 md:text-3xl">
              Tonight&apos;s darlings
            </h2>
            <p className="mt-2 max-w-xl text-stone-600">
              The plates we&apos;re especially proud of right now — on the full menu too; add here or fine-tune
              portions on the card.
            </p>
          </div>
          <Link
            href={`/menu#chefs-specials`}
            className="text-sm font-semibold text-amber-900 underline-offset-4 hover:underline"
          >
            See on menu →
          </Link>
        </div>
        {chefItems.length === 0 ? (
          <p className="mt-8 text-sm text-stone-500">The board is refreshing — the full menu always has the latest.</p>
        ) : (
          <ul className="mt-10 grid gap-5 sm:grid-cols-3">
            {chefItems.map((item) => (
              <li
                key={item.id}
                className="group flex overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm transition hover:border-amber-200/80 hover:shadow-lg"
              >
                <Link
                  href={`/menu?item=${item.id}`}
                  className="relative w-32 shrink-0 sm:w-36 overflow-hidden shadow-[2px_0_12px_-2px_rgba(28,25,23,0.2)] ring-1 ring-black/[0.04]"
                  aria-label={`View ${item.name} on the menu in ${item.category}`}
                >
                  <Image
                    src={categoryImage(item.category)}
                    alt=""
                    fill
                    className="object-cover transition duration-500 group-hover:scale-105"
                    sizes="144px"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(28,25,23,0.1)]"
                    aria-hidden
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                  <Link href={`/menu?item=${item.id}`} className="block min-w-0 text-left hover:opacity-90">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-amber-800">Chef&apos;s pick</p>
                    <p className="mt-1 font-serif text-lg font-semibold leading-snug text-stone-900">{item.name}</p>
                    <p className="font-semibold tabular-nums text-stone-800">${item.price.toFixed(2)}</p>
                    <p className="mt-1 text-xs text-stone-500">{item.category}</p>
                  </Link>
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => addItem(item)}
                      className="rounded-full bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                    >
                      Add to cart
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-y border-stone-200/80 bg-white/60 py-14 backdrop-blur-sm md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800/80">Right now</p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-stone-900 md:text-3xl">
                Made for {mealPeriodLabel(period)}
              </h2>
              <p className="mt-2 max-w-xl text-stone-600">
                The clock turns; these picks follow ({mealPeriodLabel(period)}). The full menu is always one tap away.
              </p>
            </div>
            <Link
              href={`/menu#meal-period-picks`}
              className="text-sm font-semibold text-amber-900 underline-offset-4 hover:underline"
            >
              See on menu →
            </Link>
          </div>
          {nowItems.length === 0 ? (
            <p className="mt-8 text-sm text-stone-500">
              Plenty more on the board for this hour — wander the full menu when you&apos;re ready.
            </p>
          ) : (
            <ul className="mt-10 grid gap-5 sm:grid-cols-3">
              {nowItems.map((item) => (
                <li
                  key={item.id}
                  className="group flex overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm transition hover:border-amber-200/80 hover:shadow-lg"
                >
                  <Link
                    href={`/menu?item=${item.id}`}
                    className="relative w-28 shrink-0 sm:w-32 overflow-hidden shadow-[2px_0_12px_-2px_rgba(28,25,23,0.2)] ring-1 ring-black/[0.04]"
                    aria-label={`View ${item.name} on the menu in ${item.category}`}
                  >
                    <Image
                      src={categoryImage(item.category)}
                      alt=""
                      fill
                      className="object-cover transition duration-500 group-hover:scale-105"
                      sizes="128px"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(28,25,23,0.1)]"
                      aria-hidden
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                    <Link href={`/menu?item=${item.id}`} className="block min-w-0 text-left hover:opacity-90">
                      <p className="font-serif text-base font-semibold leading-snug text-stone-900">{item.name}</p>
                      <p className="text-xs text-stone-500">{item.category}</p>
                      <p className="mt-1 font-semibold tabular-nums text-stone-800">${item.price.toFixed(2)}</p>
                    </Link>
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => addItem(item)}
                        className="rounded-full bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                      >
                        Add to cart
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
