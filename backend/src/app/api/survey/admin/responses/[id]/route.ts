import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { parsePositiveIntId } from "@/lib/auth-guard";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import { findSurveyResponseDetailById } from "@/repositories/survey-admin.repository";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function GET(request: NextRequest, context: RouteContext) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const responseId = parsePositiveIntId(rawId);
  if (!responseId) return jsonError("ID record tidak valid.", 400);

  try {
    const detail = await findSurveyResponseDetailById(responseId);
    if (!detail) return jsonError("Record responden tidak ditemukan.", 404);
    return jsonOk(detail, "Detail jawaban responden berhasil dimuat.", 200);
  } catch (err) {
    console.error("[GET /api/survey/admin/responses/[id]] Error:", err);
    return jsonError("Gagal memuat detail jawaban responden.", 500);
  }
}
