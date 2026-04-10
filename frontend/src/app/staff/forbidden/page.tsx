import Link from "next/link";
import { auth } from "@/auth";
import { isStaffSessionUser } from "@/lib/staff-access";
import { redirect } from "next/navigation";

export default async function StaffForbiddenPage() {
  const session = await auth();
  if (session?.user && isStaffSessionUser(session.user)) {
    redirect("/staff/stats");
  }

  const email = session?.user?.email;

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="font-serif text-2xl font-semibold text-stone-900">Staff access required</h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-600">
        The staff area (orders, users, menu) is only for your team. Customers stay on the storefront unless they sign in
        with a <strong className="font-semibold text-stone-800">staff</strong> account (identity role{" "}
        <code className="rounded bg-stone-100 px-1 py-0.5 text-xs">STAFF</code> via email on the Team sign-in tab) or an{" "}
        <strong className="font-semibold text-stone-800">admin</strong> account (username on the same Team tab). For Google
        sign-in, the address must
        appear in <code className="rounded bg-stone-100 px-1 py-0.5 text-xs">STAFF_EMAILS</code> or{" "}
        <code className="rounded bg-stone-100 px-1 py-0.5 text-xs">ADMIN_EMAILS</code> in{" "}
        <strong className="font-semibold text-stone-800">both</strong> the website and restaurant service env (so APIs
        accept the <code className="text-xs">?email=</code> query).
      </p>
      {email ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          You are signed in as <span className="font-mono">{email}</span>. If this should be a staff account, add this
          exact address to <code className="font-mono text-xs">STAFF_EMAILS</code> or{" "}
          <code className="font-mono text-xs">ADMIN_EMAILS</code> (and matching identity role if using email login), then
          restart services.
        </p>
      ) : null}
      <ul className="mt-6 list-disc space-y-2 pl-5 text-sm text-stone-600">
        <li>
          <strong className="text-stone-800">Staff (local dev):</strong>{" "}
          <Link href="/auth/signin?callbackUrl=%2Fstaff%2Fstats&staff=1" className="font-semibold text-amber-900 underline">
            Open sign-in
          </Link>
          , open the <em>Team</em> tab: staff use a seeded work email (e.g.{" "}
          <code className="text-xs">staff1@gustoresto.com</code>) and password; admins use username{" "}
          <code className="text-xs">guestorestoadmin</code> / password <code className="text-xs">guestorestopassword</code>{" "}
          (defaults in dev).
        </li>
        <li>
          <strong className="text-stone-800">Staff orders (after access):</strong>{" "}
          <Link href="/staff/orders" className="font-semibold text-amber-900 underline">
            /staff/orders
          </Link>{" "}
          — or open <Link href="/staff" className="font-semibold text-amber-900 underline">/staff</Link> (redirects to
          dashboard).
        </li>
      </ul>
    </div>
  );
}
