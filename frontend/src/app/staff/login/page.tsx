import { auth } from "@/auth";
import { redirect } from "next/navigation";

type Props = {
  searchParams: Promise<{ callbackUrl?: string }>;
};

export default async function StaffLoginLegacyPage({ searchParams }: Props) {
  const session = await auth();
  const p = await searchParams;
  const c =
    typeof p.callbackUrl === "string" && p.callbackUrl.startsWith("/") ? p.callbackUrl : "/staff/stats";
  if (
    session?.user &&
    ((session.user as { isStaff?: boolean; isAdmin?: boolean }).isStaff ||
      (session.user as { isAdmin?: boolean }).isAdmin)
  ) {
    redirect(c);
  }
  redirect(`/auth/signin?callbackUrl=${encodeURIComponent(c)}&staff=1`);
}
