import type { DefaultSession } from "next-auth";

export type AppRole =
  | "manager"
  | "sales"
  | "teacher"
  | "customer_care"
  | "admin_support";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AppRole;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: AppRole;
  }
}
