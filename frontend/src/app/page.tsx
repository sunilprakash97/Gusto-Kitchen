import Image from "next/image";
import Link from "next/link";
import { StaffHomeCta } from "@/components/StaffHomeCta";
import { HomeFeaturedRows } from "@/components/home/HomeFeaturedRows";
import { HomeHeroCarousel } from "@/components/home/HomeHeroCarousel";
import { LiveSitePulse } from "@/components/home/LiveSitePulse";

const galleryStrip = [
  {
    src: "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=82",
    alt: "Chef preparing food in the kitchen",
  },
  {
    src: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=82",
    alt: "Restaurant interior with warm lighting",
  },
  {
    src: "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=800&q=82",
    alt: "Plated steak and vegetables",
  },
  {
    src: "https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=800&q=82",
    alt: "Friends toasting with wine at dinner",
  },
] as const;

const passNotes = [
  {
    title: "Cold-fermented dough",
    text: "We proof pizza dough slowly so the crust blisters, shatters, and still folds without a fight.",
  },
  {
    title: "Fire, not timers",
    text: "The line cooks by sound and color — steam off the deck, char on the cornicione, a wrist flick of finishing oil.",
  },
  {
    title: "What walked in today",
    text: "Fish, herbs, and citrus shift with what our purveyors bring. Ask what just landed before you lock in your order.",
  },
  {
    title: "Hold the room for later",
    text: "Tables turn, but we save seats for reservations — quiet corners for two, long tables for six.",
    href: "/reserve",
    cta: "Reserve a table",
  },
] as const;

export default function Home() {
  return (
    <main>
      <StaffHomeCta />
      <LiveSitePulse />

      <section className="relative overflow-hidden border-b border-amber-950/10">
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-amber-200/30 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-orange-100/50 blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-14 lg:py-20 xl:py-24">
          <div className="order-2 lg:order-1">
            <p className="mb-4 inline-flex items-center rounded-full border border-amber-900/15 bg-white/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-amber-900/90 shadow-sm backdrop-blur-sm">
              Supper &amp; supper-to-go
            </p>
            <h1 className="max-w-4xl text-balance font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-stone-900 sm:text-5xl md:text-6xl lg:text-[3.25rem]">
              Honest ingredients, live fire, and a dining room that feels like yours.
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-stone-600 md:text-xl">
              Order ahead for pickup, watch the kitchen move in real time, or carve out a table before the rush —
              however you dine, we&apos;re glad you&apos;re here.
            </p>
            <div className="mt-10 flex flex-wrap gap-3 sm:gap-4">
              <Link
                href="/menu"
                className="inline-flex items-center justify-center rounded-full bg-gradient-to-br from-stone-900 to-stone-800 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-stone-900/20 transition hover:from-stone-800 hover:to-stone-700 hover:shadow-xl"
              >
                Open the menu
              </Link>
              <Link
                href="/reserve"
                className="inline-flex items-center justify-center rounded-full border-2 border-stone-300 bg-white/80 px-8 py-3.5 text-sm font-semibold text-stone-800 backdrop-blur-sm transition hover:border-amber-300 hover:bg-white"
              >
                Reserve a table
              </Link>
              <Link
                href="/cart"
                className="inline-flex items-center justify-center rounded-full border border-transparent px-4 py-3.5 text-sm font-semibold text-amber-900 underline-offset-4 hover:underline sm:px-6"
              >
                Peek at your cart →
              </Link>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <HomeHeroCarousel />
          </div>
        </div>
      </section>

      <section className="border-b border-stone-200/80 bg-white/50 py-10 md:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">
            From our kitchen to your screen
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {galleryStrip.map((g) => (
              <div
                key={g.src}
                className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-stone-200/80 shadow-lg shadow-stone-900/12 ring-1 ring-black/[0.04]"
              >
                <Image
                  src={g.src}
                  alt={g.alt}
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                  sizes="(max-width: 640px) 50vw, 25vw"
                />
                <div
                  className="pointer-events-none absolute inset-0 shadow-[inset_0_0_32px_rgba(28,25,23,0.07)]"
                  aria-hidden
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-900/40 to-transparent opacity-60 transition group-hover:opacity-40" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <HomeFeaturedRows />

      <section className="relative overflow-hidden border-y border-amber-900/10 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(217,119,6,0.12),transparent_55%),linear-gradient(to_bottom,#faf8f5,transparent_40%)] py-16 md:py-24">
        <div
          className="pointer-events-none absolute -left-24 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-amber-200/25 blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-900/75">Kitchen notebook</p>
          <h2 className="mt-3 text-balance font-serif text-2xl font-semibold tracking-tight text-stone-900 md:text-4xl">
            Peek behind the pass
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-600 md:text-lg">
            The debates we settle at family meal — crust, char, and who gets the last lemon squeeze — filed here
            like notes we&apos;d tape to the lowboy if the internet hadn&apos;t insisted on manners.
          </p>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {passNotes.map((note) => (
              <li
                key={note.title}
                className="group flex flex-col rounded-2xl border border-stone-200/90 bg-white/85 p-5 shadow-sm shadow-stone-900/[0.04] backdrop-blur-sm transition duration-300 hover:border-amber-200/80 hover:shadow-md hover:shadow-amber-950/10"
              >
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800/90">Pass note</span>
                <h3 className="mt-3 font-serif text-lg font-semibold leading-snug text-stone-900">{note.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-stone-600">{note.text}</p>
                {"href" in note && note.href ? (
                  <Link
                    href={note.href}
                    className="mt-4 inline-flex text-sm font-semibold text-amber-900 underline-offset-4 transition group-hover:underline"
                  >
                    {note.cta} →
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <div className="absolute inset-x-4 top-1/2 z-0 hidden h-52 max-w-6xl -translate-y-1/2 overflow-hidden rounded-3xl opacity-[0.08] sm:inset-x-6 md:block">
          <Image
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1800&q=80"
            alt=""
            fill
            className="object-cover"
            sizes="1200px"
            aria-hidden
          />
        </div>
        <div className="relative z-10 overflow-hidden rounded-2xl bg-gradient-to-br from-stone-900 via-stone-800 to-amber-950 px-4 py-10 text-center sm:rounded-3xl sm:px-6 sm:py-12 md:p-14">
          <div className="relative">
            <h2 className="text-balance font-serif text-2xl font-semibold text-white md:text-3xl">Still browsing?</h2>
            <p className="mx-auto mt-4 max-w-lg text-pretty text-stone-300">
              The menu is our love letter to the season — fold down the corner on what calls your name; we&apos;ll
              have it ready when you walk through the door.
            </p>
            <Link
              href="/menu"
              className="mt-8 inline-flex items-center justify-center rounded-full bg-white px-8 py-3.5 text-sm font-bold text-stone-900 shadow-lg transition hover:bg-amber-50"
            >
              Read the menu
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
