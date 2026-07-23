import { compare } from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { NextResponse } from "next/server";
import type { UserRole } from "@/types/inventory";

const AUTH_WINDOW_MS = 5 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 10;
const DUMMY_PASSWORD_HASH = "$2b$12$9QG7adFL3VJQ0fYkpwG7r.ei0GOEGtf4TjI8t0NJOHOezMK.sZ69.";

interface AuthAttempt {
  count: number;
  resetAt: number;
}

declare global {
  var stockSignalAuthAttempts: Map<string, AuthAttempt> | undefined;
}

const authAttempts = globalThis.stockSignalAuthAttempts ?? new Map<string, AuthAttempt>();
if (process.env.NODE_ENV !== "production") globalThis.stockSignalAuthAttempts = authAttempts;

const demoUser = {
  id: "demo-owner",
  name: "Maya Santos",
  email: process.env.DEMO_EMAIL ?? "owner@stocksignal.demo",
  role: "OWNER" as UserRole,
  businessId: "demo-business",
  businessName: "Northstar Supply"
};

function isRateLimited(key: string): boolean {
  const attempt = authAttempts.get(key);
  if (!attempt) return false;
  if (attempt.resetAt <= Date.now()) {
    authAttempts.delete(key);
    return false;
  }
  return attempt.count >= AUTH_MAX_ATTEMPTS;
}

function recordFailedAttempt(key: string): void {
  const current = authAttempts.get(key);
  if (!current || current.resetAt <= Date.now()) {
    authAttempts.set(key, { count: 1, resetAt: Date.now() + AUTH_WINDOW_MS });
    return;
  }
  current.count += 1;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET ?? (process.env.NODE_ENV !== "production" ? "stock-signal-local-development-secret" : undefined),
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      authorize: async (credentials) => {
        const email = String(credentials.email ?? "").trim().toLowerCase();
        const password = String(credentials.password ?? "");
        const rateLimitKey = email.slice(0, 254);

        if (!email || email.length > 254 || !password || password.length > 256 || isRateLimited(rateLimitKey)) {
          return null;
        }

        if (process.env.DEMO_MODE === "true") {
          const valid = email === demoUser.email.toLowerCase() && password === (process.env.DEMO_PASSWORD ?? "demo-password");
          if (!valid) recordFailedAttempt(rateLimitKey);
          else authAttempts.delete(rateLimitKey);
          return valid ? demoUser : null;
        }

        const { prisma } = await import("@/server/db");
        const user = await prisma.user.findUnique({
          where: { email },
          include: {
            memberships: {
              include: { business: true },
              orderBy: { createdAt: "asc" },
              take: 1
            }
          }
        });
        const passwordMatches = await compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
        const membership = user?.memberships[0];

        if (!user || !passwordMatches || !membership) {
          recordFailedAttempt(rateLimitKey);
          return null;
        }

        authAttempts.delete(rateLimitKey);
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: membership.role as UserRole,
          businessId: membership.businessId,
          businessName: membership.business.name
        };
      }
    })
  ],
  callbacks: {
    authorized({ auth: session, request }) {
      if (process.env.DEMO_MODE === "true") return true;
      if (request.nextUrl.pathname === "/login") return true;
      if (request.nextUrl.pathname.startsWith("/api/") && !session?.user) {
        return NextResponse.json({ error: "Sign in is required.", code: "UNAUTHENTICATED" }, { status: 401 });
      }
      return Boolean(session?.user);
    },
    jwt({ token, user }) {
      if (user) {
        token.role = (user as typeof demoUser).role;
        token.businessId = (user as typeof demoUser).businessId;
        token.businessName = (user as typeof demoUser).businessName;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? demoUser.id;
        session.user.role = (token.role as UserRole | undefined) ?? "VIEWER";
        session.user.businessId = String(token.businessId ?? demoUser.businessId);
        session.user.businessName = String(token.businessName ?? demoUser.businessName);
      }
      return session;
    }
  }
});
