import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifySessionCookie } from "@/lib/jwt-edge";

const ROLE_ROUTE_RULES: Array<{ prefix: string; requiredGroup: string }> = [
  { prefix: "/audit/admin", requiredGroup: "ADMIN_SPMI" },
  { prefix: "/audit/auditor", requiredGroup: "AUDITOR" },
  { prefix: "/audit/auditee", requiredGroup: "AUDITEE" },
  { prefix: "/audit/pimpinan", requiredGroup: "PIMPINAN" },
  { prefix: "/survey/admin", requiredGroup: "SURVEY_ADMIN" },
  { prefix: "/survey", requiredGroup: "SURVEY" },
];

const PUBLIC_AUTH_ROUTES = new Set(["/", "/login"]);

function getSafeRedirectPath(rawPath: string | undefined): string {
  if (rawPath && rawPath.startsWith("/") && !rawPath.startsWith("//")) {
    return rawPath;
  }
  return "/login";
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.png"
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = token ? await verifySessionCookie(token) : null;

  if (PUBLIC_AUTH_ROUTES.has(pathname)) {
    if (session) {
      const target = getSafeRedirectPath(session.redirectTo);
      if (target !== pathname) {
        return NextResponse.redirect(new URL(target, request.url));
      }
    }
    return NextResponse.next();
  }

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (
    (pathname === "/audit" || pathname.startsWith("/audit/")) &&
    session.sub.startsWith("survey:")
  ) {
    const fallback = getSafeRedirectPath(session.redirectTo);
    return NextResponse.redirect(new URL(fallback, request.url));
  }

  const matchedRule = ROLE_ROUTE_RULES.find(
    (rule) =>
      pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
  );

  if (matchedRule) {
    const hasRequiredGroup = session.groups.includes(matchedRule.requiredGroup);
    const hasMatchingDynamicRoute = Array.isArray(session.roles)
      ? session.roles.some(
          (role) =>
            role.defaultRoute === pathname ||
            pathname.startsWith(`${role.defaultRoute}/`)
        )
      : false;

    if (!hasRequiredGroup && !hasMatchingDynamicRoute) {
      const fallback = getSafeRedirectPath(session.redirectTo);
      if (fallback !== pathname) {
        return NextResponse.redirect(new URL(fallback, request.url));
      }
    }
  }

  // Proteksi ketat per role kampus pada rute /survey/[role]/*
  if (pathname === "/survey" || pathname === "/survey/dashboard") {
    const target = getSafeRedirectPath(session.redirectTo);
    if (target !== pathname) {
      return NextResponse.redirect(new URL(target, request.url));
    }
  } else if (pathname.startsWith("/survey/")) {
    const roleSegment = pathname.split("/")[2]?.toLowerCase() ?? "";
    if (roleSegment && roleSegment !== "admin" && roleSegment !== "dashboard") {
      const lowerGroups = new Set(
        session.groups.map((g) => g.trim().toLowerCase())
      );
      if (!lowerGroups.has(roleSegment)) {
        const fallback = getSafeRedirectPath(session.redirectTo);
        if (fallback !== pathname) {
          return NextResponse.redirect(new URL(fallback, request.url));
        }
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png).*)"],
};
