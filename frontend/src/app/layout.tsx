import type { Metadata } from "next";
import Link from "next/link";
import { Cormorant_Garamond, Source_Sans_3 } from "next/font/google";
import { Providers } from "@/components/Providers";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const sans = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: {
    default: "Gusto Kitchen",
    template: "%s · Gusto Kitchen",
  },
  description:
    "Italian soul, wood-fired edge — reserve a table, order ahead, and eat like you mean it.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} h-full`}>
      <body className="customer-page-gradient flex min-h-full min-w-0 flex-col overflow-x-clip text-stone-900 antialiased [text-rendering:optimizeLegibility]">
        <Providers>
          <SiteHeader />
          <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col">{children}</div>
          <footer className="no-print relative border-t border-amber-900/10 bg-gradient-to-b from-stone-50/95 via-white to-amber-50/20 py-14 text-sm text-stone-600">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-900/15 to-transparent" aria-hidden />
            <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 sm:flex-row sm:justify-between sm:gap-12 sm:px-6">
              <div>
                <p className="font-serif text-xl font-semibold tracking-tight text-stone-900">Gusto Kitchen</p>
                <p className="mt-3 max-w-sm font-serif text-[15px] italic leading-relaxed text-stone-700">
                  &ldquo;Come hungry. Leave planning your return.&rdquo;
                </p>
                <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-stone-600">
                  Neighborhood Italian soul — wood-fired crust, seasonal plates, and a dining room that hums.
                </p>
              </div>
              <div className="flex flex-wrap gap-10 sm:justify-end">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">Hours</p>
                  <ul className="mt-2 space-y-1.5 leading-relaxed">
                    <li className="font-medium text-stone-800">Nightly supper · 5pm–11pm</li>
                    <li className="text-xs text-stone-500">Seven nights · Patio, bar & dining room</li>
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">Address</p>
                  <ul className="mt-2 space-y-1.5 leading-relaxed">
                    <li className="font-medium text-stone-800">1458 Valencia St</li>
                    <li className="text-xs text-stone-500">San Francisco, CA 94110</li>
                    <li>
                      <a
                        href="https://maps.google.com/?q=1458+Valencia+St,+San+Francisco,+CA+94110"
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-900/90 underline-offset-4 hover:text-amber-800 hover:underline"
                      >
                        Get directions
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">Explore</p>
                  <ul className="mt-2 space-y-1">
                    <li>
                      <Link href="/menu" className="text-amber-900/90 underline-offset-4 hover:text-amber-800 hover:underline">
                        Menu
                      </Link>
                    </li>
                    <li>
                      <Link href="/reserve" className="text-amber-900/90 underline-offset-4 hover:text-amber-800 hover:underline">
                        Reservations
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
