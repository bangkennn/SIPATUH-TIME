import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-response";
import { AUTH_COOKIE_NAME, verifyAuthToken, type VerifiedAuthToken } from "@/lib/jwt";
import {
  findActiveRolesByUserId,
  findUserSessionStateById,
} from "@/repositories/auth.repository";

export type AdminGuardResult =
  | { ok: true; session: VerifiedAuthToken; userId: number }
  | { ok: false; response: NextResponse };

export function extractAuthToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookieToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  return cookieToken?.trim() || null;
}

/**
 * Validasi header Origin pada request mutasi (POST/PUT/PATCH/DELETE) sebagai lapis tambahan anti-CSRF.
 */
export function validateMutationOrigin(
  request: NextRequest
): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;

  const configuredOrigins = (
    process.env.FRONTEND_ORIGIN || "http://localhost:3000"
  )
    .split(",")
    .map((item) => item.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const allowedSet = new Set([
    ...configuredOrigins,
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
  ]);

  if (!allowedSet.has(origin)) {
    return jsonError("Origin request tidak diizinkan.", 403);
  }
  return null;
}

export async function requireAdminSession(
  request: NextRequest
): Promise<AdminGuardResult> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    const originError = validateMutationOrigin(request);
    if (originError) return { ok: false, response: originError };
  }

  const token = extractAuthToken(request);
  if (!token) {
    return {
      ok: false,
      response: jsonError("Autentikasi diperlukan.", 401),
    };
  }

  try {
    const session = await verifyAuthToken(token);
    if (session.sub.startsWith("survey:")) {
      return {
        ok: false,
        response: jsonError(
          "Akses ditolak. Endpoint ini khusus Administrator SPMI.",
          403
        ),
      };
    }

    const userId = Number(session.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return {
        ok: false,
        response: jsonError("Sesi tidak valid.", 401),
      };
    }

    const dbUser = await findUserSessionStateById(userId);
    if (
      !dbUser ||
      !dbUser.isActive ||
      typeof session.tv !== "number" ||
      session.tv !== dbUser.tokenVersion
    ) {
      return {
        ok: false,
        response: jsonError(
          "Sesi telah berakhir atau dicabut. Silakan login kembali.",
          401
        ),
      };
    }

    const activeRoles = await findActiveRolesByUserId(userId);
    const isAdmin = activeRoles.some((role) => role.code === "ADMIN_SPMI");
    if (!isAdmin) {
      return {
        ok: false,
        response: jsonError(
          "Akses ditolak. Endpoint ini khusus Administrator SPMI.",
          403
        ),
      };
    }

    return { ok: true, session, userId };
  } catch {
    return {
      ok: false,
      response: jsonError("Sesi tidak valid atau telah kedaluwarsa.", 401),
    };
  }
}

export function parsePositiveIntId(rawId: string): number | null {
  if (!/^\d+$/.test(rawId)) return null;
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function isMysqlErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === code
  );
}
