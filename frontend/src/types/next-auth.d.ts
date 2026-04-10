import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      
      isStaff?: boolean;
      
      isAdmin?: boolean;
      staffViaCredentials?: boolean;
      adminViaCredentials?: boolean;
    };
  }

  interface User {
    accountRole?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    isStaff?: boolean;
    isAdmin?: boolean;
    staffViaCredentials?: boolean;
    adminViaCredentials?: boolean;
  }
}
