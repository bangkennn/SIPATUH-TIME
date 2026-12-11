import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonOk } from "@/lib/api-response";
import { CAMPUS_TOKEN_COOKIE_NAME } from "@/lib/jwt";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import { listCampusSkemaKrsOptions } from "@/services/campus-academic.service";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function GET(request: NextRequest) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "1";
  const campusToken =
    request.cookies.get(CAMPUS_TOKEN_COOKIE_NAME)?.value?.trim() || "";

  const result = await listCampusSkemaKrsOptions(campusToken, forceRefresh);
  return jsonOk(result, "Daftar skema KRS berhasil dimuat.", 200);
}
