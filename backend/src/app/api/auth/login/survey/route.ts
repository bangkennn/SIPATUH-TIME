import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { validateMutationOrigin } from "@/lib/auth-guard";
import { AUTH_COOKIE_NAME, CAMPUS_TOKEN_COOKIE_NAME } from "@/lib/jwt";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientIp,
  recordFailedLoginAttempt,
} from "@/lib/rate-limit";
import { surveyLoginRequestSchema } from "@/schemas/auth.schema";
import { AuthServiceError } from "@/services/auth.service";
import { loginSurveyViaCampusApi } from "@/services/survey-auth.service";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(),
  });
}

export async function POST(request: NextRequest) {
  const originError = validateMutationOrigin(request);
  if (originError) return originError;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Payload JSON tidak valid.", 400);
  }

  const parsed = surveyLoginRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi input login survey gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  const clientIp = getClientIp(request);
  const limitCheck = checkLoginRateLimit(
    "survey",
    clientIp,
    parsed.data.identifier
  );
  if (!limitCheck.allowed) {
    const res = jsonError(
      `Terlalu banyak percobaan login gagal. Coba lagi dalam ${Math.ceil(limitCheck.retryAfterSeconds / 60)} menit.`,
      429
    );
    res.headers.set("Retry-After", String(limitCheck.retryAfterSeconds));
    return res;
  }

  try {
    const result = await loginSurveyViaCampusApi(parsed.data);
    clearLoginRateLimit("survey", clientIp, parsed.data.identifier);

    const response = jsonOk(
      {
        expiresInSeconds: result.expiresInSeconds,
        user: result.user,
        groups: result.groups,
        roles: result.roles,
        activeRole: result.activeRole,
        redirectTo: result.redirectTo,
      },
      "Login survey berhasil.",
      200
    );

    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: result.token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: result.expiresInSeconds,
    });

    if (result.campusToken) {
      response.cookies.set({
        name: CAMPUS_TOKEN_COOKIE_NAME,
        value: result.campusToken,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: result.expiresInSeconds,
      });
    }

    return response;
  } catch (err) {
    if (err instanceof AuthServiceError) {
      if (err.statusCode === 401 || err.statusCode === 403) {
        recordFailedLoginAttempt("survey", clientIp, parsed.data.identifier);
      }
      return jsonError(err.message, err.statusCode);
    }
    console.error("[POST /api/auth/login/survey] Unexpected error:", err);
    return jsonError(
      "Terjadi kesalahan pada server saat memproses login survey.",
      500
    );
  }
}
