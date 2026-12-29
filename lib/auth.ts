// lib/auth.ts
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) return null;

        const email = String(credentials.email).trim().toLowerCase();
        const password = String(credentials.password);

        if (email.length > 254 || password.length > 200) {
          return null;
        }

        // Rate limit login attempts per email (5 attempts per 15 minutes)
        const ip =
          request?.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          request?.headers?.get("x-real-ip")?.trim() ||
          "unknown";
        const limitResult = checkRateLimit(
          `login:${ip}:${email}`,
          5,
          15 * 60 * 1000,
        );
        if (!limitResult.allowed) {
          console.warn(
            `[SECURITY] Login rate limit exceeded for email=${email} ip=${ip}`,
          );
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user) {
          console.warn(
            `[SECURITY] Failed login attempt (unknown user) email=${email} ip=${ip}`,
          );
          return null;
        }

        const isValid = await bcrypt.compare(password, user.password);

        if (!isValid) {
          console.warn(
            `[SECURITY] Failed login attempt (invalid password) email=${email} ip=${ip}`,
          );
          return null;
        }

        console.info(`[SECURITY] Admin login succeeded email=${email} ip=${ip}`);
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  pages: {
    signIn: "/admin/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8, // 8 hours
  },
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = String(token.id);
      }
      return session;
    },
  },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
});
