"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

const SLIDES = [
  {
    src: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=1600&q=82",
    alt: "Stack of pancakes with syrup and berries",
    caption: "First light, first bite",
    sub: "Brunch rolls out sweet, sharp, and unapologetic",
  },
  {
    src: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1600&q=82",
    alt: "Fresh vegetable salad bowl",
    caption: "Green, crisp, now",
    sub: "Antipasti and salads that taste like the season meant it",
  },
  {
    src: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=82",
    alt: "Table spread with many dishes for sharing",
    caption: "Pass the platters",
    sub: "Share everything or hoard the last bite — we won't judge",
  },
  {
    src: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=82",
    alt: "Wine glasses and dinner setting",
    caption: "The room at golden hour",
    sub: "Low light, clinking glass, the good kind of loud",
  },
  {
    src: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1600&q=82",
    alt: "Grilled burgers and sides",
    caption: "Smoke, sizzle, repeat",
    sub: "From the line until the last cover",
  },
] as const;

const INTERVAL_MS = 5500;

export function HomeHeroCarousel() {
  const [index, setIndex] = useState(0);

  const go = useCallback((dir: -1 | 1) => {
    setIndex((i) => (i + dir + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => go(1), INTERVAL_MS);
    return () => window.clearInterval(t);
  }, [go]);

  return (
    <div className="relative w-full">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-stone-200/90 bg-stone-200 shadow-[0_20px_50px_-12px_rgba(28,25,23,0.18),0_8px_16px_-8px_rgba(28,25,23,0.08)] ring-1 ring-black/[0.05] sm:aspect-[16/11] sm:rounded-3xl md:aspect-[16/10]">
        {SLIDES.map((s, i) => (
          <div
            key={s.src}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              i === index ? "z-10 opacity-100" : "z-0 opacity-0"
            }`}
            aria-hidden={i !== index}
          >
            <Image
              src={s.src}
              alt={s.alt}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 560px"
              priority={i === 0}
            />
            <div
              className="pointer-events-none absolute inset-0 shadow-[inset_0_0_48px_rgba(28,25,23,0.1)]"
              aria-hidden
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/75 via-stone-900/15 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 z-20 p-4 sm:p-6">
              <p className="font-serif text-xl font-semibold text-white sm:text-2xl">{s.caption}</p>
              <p className="mt-1 text-sm text-white/85">{s.sub}</p>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => go(-1)}
          className="absolute left-2 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/35 text-lg text-white backdrop-blur-sm transition hover:bg-black/50 sm:left-3"
          aria-label="Previous slide"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          className="absolute right-2 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/35 text-lg text-white backdrop-blur-sm transition hover:bg-black/50 sm:right-3"
          aria-label="Next slide"
        >
          ›
        </button>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full transition-all ${
              i === index ? "w-8 bg-amber-600" : "w-2 bg-stone-300 hover:bg-stone-400"
            }`}
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === index}
          />
        ))}
      </div>
    </div>
  );
}
