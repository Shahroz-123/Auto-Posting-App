import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";

// Routes that do NOT require authentication
const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password"];
const AUTH_REDIRECT_PATHS = ["/login", "/signup"];

// Routes that require ADMIN role
const ADMIN_ONLY_PATHS = ["/admin", "/settings", "/team"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public assets, API auth routes, _next internals
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/public") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const session = await getSessionFromRequest(req);

  // ── Not logged in → 401 for APIs, redirect to /login for pages ───────────
  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
      return NextResponse.next();
    }
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const roleHome = session.role === "ADMIN" ? "/admin/dashboard" : "/user/dashboard";

  // ── Already logged in → redirect away from /login and /signup ─────────────
  if (AUTH_REDIRECT_PATHS.some((p) => pathname.startsWith(p))) {
    const dashUrl = req.nextUrl.clone();
    dashUrl.pathname = roleHome;
    return NextResponse.redirect(dashUrl);
  }

  // ── Root / and /dashboard → redirect to role-specific dashboard ───────────
  if (pathname === "/" || pathname === "/dashboard") {
    const dashUrl = req.nextUrl.clone();
    dashUrl.pathname = roleHome;
    return NextResponse.redirect(dashUrl);
  }

  // ── Admin-only APIs ───────────────────────────────────────────────────────
  if (pathname.startsWith("/api/admin") && session.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Forbidden: Admin access required" },
      { status: 403 }
    );
  }

  // ── Admin-only pages ──────────────────────────────────────────────────────
  if (ADMIN_ONLY_PATHS.some((p) => pathname.startsWith(p)) && session.role !== "ADMIN") {
    const userDashUrl = req.nextUrl.clone();
    userDashUrl.pathname = "/user/dashboard";
    return NextResponse.redirect(userDashUrl);
  }

  // Forward session info as headers for Server Components
  const res = NextResponse.next();
  res.headers.set("x-user-id", String(session.userId));
  res.headers.set("x-user-role", session.role);
  res.headers.set("x-user-name", session.name);
  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
