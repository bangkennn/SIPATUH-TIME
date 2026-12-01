import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { AUTH_COOKIE_NAME } from "@/lib/jwt";
import {
  AuthServiceError,
  getSessionFromJwt,
} from "@/services/auth.service";

function extractToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  const cookieToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  return cookieToken?.trim() || null;
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(),
  });
}

export async function GET(request: NextRequest) {
  const token = extractToken(request);
  if (!token) {
    return jsonError("Autentikasi diperlukan.", 401);
  }

  try {
    const session = await getSessionFromJwt(token);
    return jsonOk(session, "Sesi aktif.", 200);
  } catch (err) {
    if (err instanceof AuthServiceError) {
      return jsonError(err.message, err.statusCode);
    }
    console.error("[GET /api/auth/me] Unexpected error:", err);
    return jsonError("Gagal memverifikasi sesi pengguna.", 500);
  }
}
