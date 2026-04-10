import Link from "next/link";

type PaySuccessShellProps = {
  children: React.ReactNode;
  
  footerClassName?: string;
};

export function PaySuccessShell({ children, footerClassName = "" }: PaySuccessShellProps) {
  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center sm:px-6 sm:py-16">
      <h1 className="text-balance font-serif text-2xl font-semibold text-stone-900 sm:text-3xl">Payment received</h1>
      {children}
      <p className={`mt-4 text-pretty text-sm text-stone-500 ${footerClassName}`.trim()}>
        Orders are marked paid when Stripe delivers a verified{" "}
        <code className="rounded bg-stone-100 px-1">payment_intent.succeeded</code> webhook to the kitchen API; this
        page also tries <code className="rounded bg-stone-100 px-1">POST confirm-payment</code> for a quick receipt.
      </p>
      <div className={`mt-8 flex flex-wrap justify-center gap-3 ${footerClassName}`.trim()}>
        <Link
          href="/orders"
          className="inline-block rounded-full bg-stone-900 px-8 py-3 text-sm font-semibold text-white hover:bg-stone-800"
        >
          Order history
        </Link>
        <Link
          href="/"
          className="inline-block rounded-full border border-stone-300 px-8 py-3 text-sm font-semibold text-stone-800 hover:border-stone-400"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
