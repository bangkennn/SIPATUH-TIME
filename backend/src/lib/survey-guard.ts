import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-response";
import { extractAuthToken, validateMutationOrigin } from "@/lib/auth-guard";
import { verifyAuthToken, type VerifiedAuthToken } from "@/lib/jwt";

export type SurveyAdminGuardResult =
  | { ok: true; session: VerifiedAuthToken }
  | { ok: false; response: NextResponse };

export type SurveyRespondentGuardResult =
  | {
      ok: true;
      session: VerifiedAuthToken;
      username: string;
      fullName: string;
      respondentRoles: string[];
      primaryRespondentRole: string;
    }
  | { ok: false; response: NextResponse };

export async function requireSurveyAdminSession(
  request: NextRequest
): Promise<SurveyAdminGuardResult> {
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
    if (!session.groups.includes("SURVEY_ADMIN")) {
      return {
        ok: false,
        response: jsonError(
          "Akses ditolak. Endpoint ini khusus Administrator Survey.",
          403
        ),
      };
    }
    return { ok: true, session };
  } catch {
    return {
      ok: false,
      response: jsonError("Sesi tidak valid atau telah kedaluwarsa.", 401),
    };
  }
}

export async function requireSurveySession(
  request: NextRequest
): Promise<SurveyRespondentGuardResult> {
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
    if (!session.groups.includes("SURVEY")) {
      return {
        ok: false,
        response: jsonError(
          "Akses ditolak. Endpoint ini khusus pengguna mode Survey.",
          403
        ),
      };
    }

    const specificRoles = session.groups
      .filter((g) => g !== "SURVEY" && g !== "SURVEY_ADMIN")
      .map((g) => g.trim().toLowerCase())
      .filter(Boolean);

    const respondentRoles =
      specificRoles.length > 0 ? specificRoles : ["umum"];

    return {
      ok: true,
      session,
      username: session.username,
      fullName: session.name || session.username,
      respondentRoles,
      primaryRespondentRole: respondentRoles[0],
    };
  } catch {
    return {
      ok: false,
      response: jsonError("Sesi tidak valid atau telah kedaluwarsa.", 401),
    };
  }
}
