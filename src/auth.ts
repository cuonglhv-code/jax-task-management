import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import {
  getAllowlistEntry,
  provisionUserFromAllowlist,
  storeGoogleRefreshToken,
} from "@/lib/db/queries/users";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      authorization: {
        params: {
          access_type: "offline",
          prompt: "consent",
          scope:
            "openid email profile https://www.googleapis.com/auth/calendar.events",
        },
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async signIn({ user, profile }) {
      if (!user.email) return false;
      if (profile?.email_verified === false) return false;
      const entry = await getAllowlistEntry(user.email);
      return entry !== null;
    },
    async jwt({ token, user, account }) {
      if (user?.email) {
        const dbUser = await provisionUserFromAllowlist(
          user.email,
          user.name ?? user.email
        );
        token.userId = dbUser.id;
        token.role = dbUser.role;

        if (account?.refresh_token) {
          await storeGoogleRefreshToken(dbUser.id, account.refresh_token);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.userId as string;
        session.user.role = token.role as
          | "manager"
          | "sales"
          | "teacher"
          | "customer_care"
          | "admin_support";
      }
      return session;
    },
  },
});
