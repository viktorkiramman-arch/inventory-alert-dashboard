import { auth } from "@/auth";
import { AppError } from "@/lib/http";
import type { NextRequest } from "next/server";
import type { UserRole } from "@/types/inventory";

export interface AppSession {
  userId: string;
  businessId: string;
  businessName: string;
  role: UserRole;
  name: string;
}

export async function getAppSession(): Promise<AppSession> {
  if (process.env.DEMO_MODE === "true") {
    return { userId: "demo-owner", businessId: "demo-business", businessName: "Northstar Supply", role: "OWNER", name: "Maya Santos" };
  }
  const session = await auth();
  if (!session?.user) throw new AppError(401, "Sign in is required.", "UNAUTHENTICATED");
  if (!session.user.id || !session.user.businessId) throw new AppError(401, "The session is incomplete. Sign in again.", "INVALID_SESSION");
  return {
    userId: session.user.id,
    businessId: session.user.businessId,
    businessName: session.user.businessName,
    role: session.user.role,
    name: session.user.name ?? "User"
  };
}

export function requireRole(session: AppSession, allowed: UserRole[]): void {
  if (!allowed.includes(session.role)) throw new AppError(403, "You do not have permission to perform this action.", "FORBIDDEN");
}

export function requireSameOrigin(request: NextRequest): void {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    throw new AppError(403, "Cross-site requests are not allowed.", "CSRF_REJECTED");
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    throw new AppError(403, "The request origin is not allowed.", "CSRF_REJECTED");
  }
}
