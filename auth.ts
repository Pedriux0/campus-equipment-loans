// Auth.js (NextAuth v5) configuration: Credentials login with the user's role
// carried in the session (jwt + session callbacks, as in week 13 Q5 / Q10).
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { verifyCredentials } from "@/lib/users";
import type { Role } from "@/lib/types";

// Tell TypeScript about the extra fields we put on the user, token and session.
declare module "next-auth" {
  interface User {
    role?: Role;
    username?: string;
  }
  interface Session {
    user: { role: Role; username: string } & DefaultSession["user"];
  }
}
declare module "@auth/core/jwt" {
  interface JWT {
    role?: Role;
    username?: string;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // AUTH_SECRET is read from .env.local (never committed).
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 }, // one 8-hour shift
  pages: { signIn: "/login" },
  trustHost: true, // runs on localhost / a campus server, not behind Vercel

  providers: [
    Credentials({
      credentials: { username: {}, password: {} },
      // Runs on the server only. Returning null = "invalid username or password".
      async authorize(credentials) {
        const username = typeof credentials?.username === "string" ? credentials.username.trim() : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";
        if (!username || !password || username.length > 50 || password.length > 200) return null;

        const user = await verifyCredentials(username, password);
        if (!user) return null;
        return { id: user.username, name: user.displayName, username: user.username, role: user.role };
      },
    }),
  ],

  callbacks: {
    // 1) At login, copy the role from the user into the signed token (cookie).
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.username = user.username;
      }
      return token;
    },
    // 2) On every auth() call, expose the role from the token to our code.
    session({ session, token }) {
      if (token.role) session.user.role = token.role;
      if (token.username) session.user.username = token.username;
      return session;
    },
  },
});
