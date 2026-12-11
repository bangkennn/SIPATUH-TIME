import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { parsePositiveIntId } from "@/lib/auth-guard";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import {
  deleteSurveyQuestion,
  findSurveyCategoryById,
  SurveyQuestionValidationError,
  updateSurveyQuestion,
} from "@/repositories/survey-admin.repository";
import { surveyQuestionSchema } from "@/schemas/survey.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const id = parsePositiveIntId(rawId);
  if (!id) return jsonError("ID pertanyaan tidak valid.", 400);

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

    const updated = await updateSurveyQuestion(id, parsed.data);
    if (!updated) return jsonError("Pertanyaan tidak ditemukan.", 404);
    return jsonOk(updated, "Pertanyaan survey berhasil diperbarui.", 200);
  } catch (err) {
    if (err instanceof SurveyQuestionValidationError) {
      return jsonError(err.message, err.statusCode);
    }
    console.error("[PUT /api/survey/admin/questions/[id]] Error:", err);
    return jsonError("Gagal memperbarui pertanyaan survey.", 500);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const id = parsePositiveIntId(rawId);
  if (!id) return jsonError("ID pertanyaan tidak valid.", 400);

  try {
    const deleted = await deleteSurveyQuestion(id);
    if (!deleted) return jsonError("Pertanyaan tidak ditemukan.", 404);
    return jsonOk({ id }, "Pertanyaan survey berhasil dihapus.", 200);
  } catch (err) {
    console.error("[DELETE /api/survey/admin/questions/[id]] Error:", err);
    return jsonError("Gagal menghapus pertanyaan survey.", 500);
  }
}
