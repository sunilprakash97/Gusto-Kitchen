import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { getAuthSecret } from "@/lib/auth-secret";

const authSecret = getAuthSecret();
if (!authSecret) {
  throw new Error(
    "Set AUTH_SECRET or NEXTAUTH_SECRET in frontend/.env.local (e.g. output of `openssl rand -base64 32`). Required in every environment."
  );
}

function javaApiBaseForServer(): string {
  const pub = process.env.NEXT_PUBLIC_API_URL?.trim() ?? "";
  if (pub.startsWith("http://") || pub.startsWith("https://")) {
    return pub.replace(/\/$/, "");
  }
  return (process.env.API_GATEWAY_BACKEND_URL ?? "http://127.0.0.1:8070").replace(/\/$/, "");
}

function googleOAuthConfigured(): boolean {
  const id = process.env.GOOGLE_CLIENT_ID?.trim();
  const secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return Boolean(id && secret);
}

const DEFAULT_STAFF_EMAILS = "staff1@gustoresto.com,staff2@gustoresto.com";
const DEFAULT_ADMIN_EMAILS = "admin@guestoresto.com";

function parseStaffEmails(): Set<string> {
  const raw = process.env.STAFF_EMAILS ?? DEFAULT_STAFF_EMAILS;
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

function parseAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? DEFAULT_ADMIN_EMAILS;
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

function emailIsAdminFromEnv(email: string | null | undefined): boolean {
  if (!email) return false;
  const admins = parseAdminEmails();
  if (admins.size === 0) return false;
  return admins.has(email.trim().toLowerCase());
}

function emailIsStaffFromEnv(email: string | null | undefined): boolean {
  if (!email) return false;
  if (emailIsAdminFromEnv(email)) return true;
  const staff = parseStaffEmails();
  if (staff.size === 0) return false;
  return staff.has(email.trim().toLowerCase());
}

const DEFAULT_ADMIN_CONSOLE_USER = "guestorestoadmin";
const DEFAULT_ADMIN_CONSOLE_PASS = "guestorestopassword";
const DEFAULT_ADMIN_SESSION_EMAIL = "admin@guestoresto.com";

function resolvedAdminConsoleUsername(): string {
  return (
    process.env.ADMIN_CONSOLE_USERNAME?.trim() ||
    process.env.ADMIN_LOGIN_USERNAME?.trim() ||
    DEFAULT_ADMIN_CONSOLE_USER
  );
}

function resolvedAdminConsolePassword(): string {
  return (
    process.env.ADMIN_CONSOLE_PASSWORD ?? process.env.ADMIN_LOGIN_PASSWORD ?? DEFAULT_ADMIN_CONSOLE_PASS
  );
}

function resolvedAdminSessionEmail(): string {
  const e = process.env.ADMIN_SESSION_EMAIL?.trim() ?? process.env.ADMIN_CREDENTIALS_EMAIL?.trim();
  return e && e.length > 0 ? e : DEFAULT_ADMIN_SESSION_EMAIL;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: authSecret,
  pages: {
    signIn: "/auth/signin",
  },
  providers: [
    ...(googleOAuthConfigured()
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
          }),
        ]
      : []),
    Credentials({
      id: "customer-email",
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email;
        const password = credentials?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }
        try {
          const res = await fetch(`${javaApiBaseForServer()}/api/auth/email-login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email.trim(), password }),
          });
          if (!res.ok) {
            return null;
          }
          let data: unknown;
          try {
            data = await res.json();
          } catch {
            return null;
          }
          if (!data || typeof data !== "object") return null;
          const rec = data as Record<string, unknown>;
          const em = typeof rec.email === "string" ? rec.email.trim() : "";
          if (!em) return null;
          const displayName = typeof rec.displayName === "string" ? rec.displayName.trim() : "";
          const role = typeof rec.role === "string" ? rec.role.trim().toUpperCase() : "CUSTOMER";
          return {
            id: em,
            email: em,
            name: displayName || em,
            accountRole: role,
          };
        } catch {
          return null;
        }
      },
    }),
    Credentials({
      id: "admin-credentials",
      name: "Admin console",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const username = credentials?.username;
        const password = credentials?.password;
        if (typeof username !== "string" || typeof password !== "string") {
          return null;
        }
        const okUser = resolvedAdminConsoleUsername();
        const okPass = resolvedAdminConsolePassword();
        if (!okUser || !okPass || username !== okUser || password !== okPass) {
          return null;
        }
        const sessionEmail = resolvedAdminSessionEmail();
        return {
          id: "credentials-admin",
          email: sessionEmail,
          name: "Admin",
          accountRole: "ADMIN",
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user, account }) {
      if (account && account.type === "credentials") {
        if (account.provider === "admin-credentials") {
          token.isAdmin = true;
          token.isStaff = true;
          token.adminViaCredentials = true;
          token.staffViaCredentials = false;
          if (user?.email) token.email = user.email;
          return token;
        }
        if (account.provider === "customer-email") {
          token.adminViaCredentials = false;
          token.staffViaCredentials = false;
          const ar =
            user && typeof (user as { accountRole?: string }).accountRole === "string"
              ? (user as { accountRole: string }).accountRole.toUpperCase()
              : "CUSTOMER";
          token.isAdmin = ar === "ADMIN";
          token.isStaff = ar === "STAFF" || ar === "ADMIN";
          if (user?.email) token.email = user.email;
          return token;
        }
        
        token.staffViaCredentials = false;
        token.adminViaCredentials = false;
        if (user?.email) {
          token.email = user.email;
          token.isStaff = emailIsStaffFromEnv(user.email);
          token.isAdmin = emailIsAdminFromEnv(user.email);
        }
        return token;
      }
      if (account?.provider === "google") {
        token.staffViaCredentials = false;
        token.adminViaCredentials = false;
        const email = user?.email ?? (typeof token.email === "string" ? token.email : undefined);
        if (user?.email) token.email = user.email;
        token.isAdmin = emailIsAdminFromEnv(email);
        token.isStaff = emailIsStaffFromEnv(email);
        return token;
      }
      const email = typeof token.email === "string" ? token.email : undefined;
      if (token.adminViaCredentials) {
        token.isAdmin = true;
        token.isStaff = true;
        return token;
      }
      if (token.staffViaCredentials) {
        token.isStaff = true;
        return token;
      }
      token.isAdmin = emailIsAdminFromEnv(email);
      token.isStaff = emailIsStaffFromEnv(email);
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.isStaff = Boolean(token.isStaff);
        session.user.isAdmin = Boolean(token.isAdmin);
        session.user.staffViaCredentials = Boolean(token.staffViaCredentials);
        session.user.adminViaCredentials = Boolean(token.adminViaCredentials);
        if (typeof token.email === "string" && token.email) {
          session.user.email = token.email;
        }
      }
      return session;
    },
  },
});
