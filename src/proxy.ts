import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function proxy(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true } });
   if (!session) return NextResponse.redirect(new URL("/ift-trame", request.url));
  const [person] = await db.select({ role: user.role }).from(user).where(eq(user.id, session.user.id)).limit(1);
  const allowed = request.nextUrl.pathname.startsWith("/admin")
    ? person?.role === "admin_institut"
    : person?.role === "admin_institut" || person?.role === "responsable_communaute";
  if (!allowed) return NextResponse.redirect(new URL("/acces-refuse", request.url));
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/dashboard/:path*", "/admin/:path*", "/espace-communaute/:path*"] };
