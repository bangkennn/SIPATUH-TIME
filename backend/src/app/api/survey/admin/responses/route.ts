import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { parsePositiveIntId } from "@/lib/auth-guard";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import { getSurveyResponsesReport } from "@/repositories/survey-admin.repository";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function GET(request: NextRequest) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const rawSurveyId = searchParams.get("surveyId");
  const surveyId = rawSurveyId
    ? parsePositiveIntId(rawSurveyId) ?? undefined
    : undefined;
  const rawCategoryId = searchParams.get("categoryId");
  const categoryId = rawCategoryId
    ? parsePositiveIntId(rawCategoryId) ?? undefined
    : undefined;
  const rawDosenId = searchParams.get("dosenId");
  const dosenId = rawDosenId
    ? parsePositiveIntId(rawDosenId) ?? undefined
    : undefined;
  const roleCode = searchParams.get("roleCode") ?? undefined;
  const search = searchParams.get("search") ?? undefined;

  try {
    const report = await getSurveyResponsesReport({
      surveyId,
      categoryId,
      dosenId,
      roleCode,
      search,
    });
    return jsonOk(report, "Laporan hasil responden berhasil dimuat.", 200);
  } catch (err) {
    console.error("[GET /api/survey/admin/responses] Error:", err);
    return jsonError("Gagal memuat laporan hasil responden.", 500);
  }
}
