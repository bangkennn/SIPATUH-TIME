import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { parsePositiveIntId } from "@/lib/auth-guard";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import {
  createSurveyQuestion,
  findSurveyCategoryById,
  listSurveyQuestions,
  SurveyQuestionValidationError,
} from "@/repositories/survey-admin.repository";
import { surveyQuestionSchema } from "@/schemas/survey.schema";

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
  const roleCode = searchParams.get("roleCode") ?? undefined;
  const questionType = searchParams.get("questionType") ?? undefined;
  const search = searchParams.get("search") ?? undefined;

  try {
    const questions = await listSurveyQuestions({
      surveyId,
      categoryId,
      roleCode,
      questionType,
      search,
    });
    return jsonOk(questions, "Bank pertanyaan berhasil dimuat.", 200);
  } catch (err) {
    console.error("[GET /api/survey/admin/questions] Error:", err);
    return jsonError("Gagal memuat bank pertanyaan survey.", 500);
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

  const parsed = surveyQuestionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi pertanyaan gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  try {
    const category = await findSurveyCategoryById(parsed.data.categoryId);
    if (!category) {
      return jsonError("Kategori pertanyaan tidak ditemukan.", 404);
    }

    const created = await createSurveyQuestion(parsed.data);
    return jsonOk(created, "Pertanyaan survey berhasil ditambahkan.", 201);
  } catch (err) {
    if (err instanceof SurveyQuestionValidationError) {
      return jsonError(err.message, err.statusCode);
    }
    console.error("[POST /api/survey/admin/questions] Error:", err);
    return jsonError("Gagal menambahkan pertanyaan survey.", 500);
  }
}
