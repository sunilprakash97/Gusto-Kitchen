import { auth } from "@/auth";
import { isStaffSessionUser } from "@/lib/staff-access";
import { getAuthSecret } from "@/lib/auth-secret";
import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";

function tokenMarksStaff(token: unknown): boolean {
  if (!token || typeof token !== "object") return false;
  const t = token as {
    isStaff?: boolean;
    isAdmin?: boolean;
    staffViaCredentials?: boolean;
    adminViaCredentials?: boolean;
  };
  return Boolean(
    t.isStaff || t.isAdmin || t.staffViaCredentials || t.adminViaCredentials
  );
}

function isStaffPath(path: string): boolean {
  return path === "/staff" || path.startsWith("/staff/");
}

export default auth(async (req) => {
  const path = req.nextUrl.pathname;

  const needsAuth =
    path === "/reserve" ||
    path === "/pay" ||
    path.startsWith("/pay/") ||
    path === "/profile" ||
    path === "/orders" ||
    path.startsWith("/orders/") ||
    isStaffPath(path);

  if (isStaffPath(path)) {
    
    if (path === "/staff/forbidden") {
      return NextResponse.next();
    }
    if (!req.auth) {
      const u = new URL("/auth/signin", req.nextUrl.origin);
      const back = path === "/staff/login" ? "/staff" : path;
      u.searchParams.set("callbackUrl", back);
      u.searchParams.set("staff", "1");
      return NextResponse.redirect(u);
    }
    const secret = getAuthSecret();
    const token = secret ? await getToken({ req, secret }) : null;
    const jwtStaff = tokenMarksStaff(token);
    if (!isStaffSessionUser(req.auth.user) && !jwtStaff) {
      return NextResponse.redirect(new URL("/staff/forbidden", req.nextUrl.origin));
    }
    return NextResponse.next();
  }

  if (needsAuth && !req.auth) {
    const signIn = new URL("/auth/signin", req.nextUrl.origin);
    signIn.searchParams.set("callbackUrl", path);
    return NextResponse.redirect(signIn);
  }
  return NextResponse.next();
});

export const config = {
  matcher: [
    "/reserve",
    "/pay",
    "/pay/:path*",
    "/profile",
    "/orders",
    "/orders/:path*",
    "/staff",
    "/staff/:path*",
  ],
};
