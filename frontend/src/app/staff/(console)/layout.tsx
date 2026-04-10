import { auth } from "@/auth";
import { StaffShell } from "@/components/staff/StaffShell";
import { isStaffSessionUser } from "@/lib/staff-access";
import { redirect } from "next/navigation";

export default async function StaffConsoleLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) {
    redirect("/auth/signin?callbackUrl=%2Fstaff%2Fstats&staff=1");
  }
  if (!isStaffSessionUser(session.user)) {
    redirect("/staff/forbidden");
  }
  return <StaffShell>{children}</StaffShell>;
}
