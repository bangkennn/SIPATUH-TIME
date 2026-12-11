import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { isMysqlErrorCode, parsePositiveIntId } from "@/lib/auth-guard";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import {
  createSurveyCategory,
  listSurveyCategories,
} from "@/repositories/survey-admin.repository";
import { surveyCategorySchema } from "@/schemas/survey.schema";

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

  try {
    const categories = await listSurveyCategories(surveyId);
    return jsonOk(categories, "Daftar section survey berhasil dimuat.", 200);
  } catch (err) {
    console.error("[GET /api/survey/admin/categories] Error:", err);
    return jsonError("Gagal memuat daftar section survey.", 500);
  }
}

export async function POST(request: NextRequest) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Payload JSON tidak valid.", 400);
  }

  const parsed = surveyCategorySchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi section gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  try {
    const created = await createSurveyCategory(parsed.data);
    return jsonOk(created, "Section/kategori berhasil ditambahkan.", 201);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_DUP_ENTRY")) {
      return jsonError(
        `Section "${parsed.data.name}" sudah ada di Master Section.`,
        409
      );
    }
    console.error("[POST /api/survey/admin/categories] Error:", err);
    return jsonError("Gagal menambahkan section survey.", 500);
  }
}
