import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { CAMPUS_TOKEN_COOKIE_NAME } from "@/lib/jwt";
import { requireSurveySession } from "@/lib/survey-guard";
import { listPublishedSurveysForRespondent } from "@/repositories/survey-respondent.repository";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function GET(request: NextRequest) {
  const guard = await requireSurveySession(request);
  if (!guard.ok) return guard.response;

  const campusToken =
    request.cookies.get(CAMPUS_TOKEN_COOKIE_NAME)?.value?.trim() || "";

  try {
    const surveys = await listPublishedSurveysForRespondent(
      guard.username,
      guard.respondentRoles,
      campusToken
    );

    return jsonOk(
      {
        respondent: {
          username: guard.username,
          fullName: guard.fullName,
          roles: guard.respondentRoles,
        },
        surveys,
      },
      "Daftar survey responden berhasil dimuat.",
      200
    );
  } catch (err) {
    console.error("[GET /api/survey/my-surveys] Error:", err);
    return jsonError("Gagal memuat daftar survey Anda.", 500);
  }
}
