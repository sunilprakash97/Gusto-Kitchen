import { auth } from "@/auth";
import { isStaffSessionUser } from "@/lib/staff-access";
import { redirect } from "next/navigation";

type Props = {
  searchParams: Promise<{ next?: string }>;
};

function safeNext(next: string | undefined): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) {
    return "/";
  }
  if (next.startsWith("/auth/post-login")) {
    return "/";
  }
  return next;
}

export default async function PostLoginPage({ searchParams }: Props) {
  const session = await auth();
  const { next: nextRaw } = await searchParams;
  const next = safeNext(nextRaw);

  if (!session?.user) {
    redirect(`/auth/signin?callbackUrl=${encodeURIComponent(next)}`);
  }

  if (isStaffSessionUser(session.user)) {
    redirect("/staff/stats");
  }

  redirect(next);
}
