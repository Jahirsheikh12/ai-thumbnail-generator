import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { getNextAuthSecret, hasGoogleAuth, isDemoAuthEnabled } from "@/lib/runtime";

const providers: NextAuthOptions["providers"] = [];

if (hasGoogleAuth()) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  );
}

if (isDemoAuthEnabled()) {
  providers.push(
    CredentialsProvider({
      id: "credentials",
      name: "Demo Access",
      credentials: {
        intent: { label: "Intent", type: "text" },
      },
      async authorize(credentials) {
        if (credentials?.intent !== "demo-access") {
          return null;
        }

        return {
          id: "demo-creator",
          email: "demo@thumbsync.local",
          name: "Demo Creator",
          image: null,
        };
      },
    }),
  );
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  providers,
  callbacks: {
    async jwt({ token, account, profile, user }) {
      if (account) {
        token.id = token.sub;
        token.idToken = account.id_token;
      }

      if (user?.id) {
        token.id = user.id;
      }

      if (profile && !token.id) {
        token.id = token.sub;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? token.sub ?? "";
      }
      session.idToken = token.idToken;
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  secret: getNextAuthSecret(),
};
