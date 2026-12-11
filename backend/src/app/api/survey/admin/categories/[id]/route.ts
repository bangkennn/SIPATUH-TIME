import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { isMysqlErrorCode, parsePositiveIntId } from "@/lib/auth-guard";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import {
  deleteSurveyCategory,
  findSurveyCategoryById,
  updateSurveyCategory,
} from "@/repositories/survey-admin.repository";
import { surveyCategorySchema } from "@/schemas/survey.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const id = parsePositiveIntId(rawId);
  if (!id) return jsonError("ID section tidak valid.", 400);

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
    const updated = await updateSurveyCategory(id, parsed.data);
    if (!updated) return jsonError("Section tidak ditemukan.", 404);
    return jsonOk(updated, "Section survey berhasil diperbarui.", 200);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_DUP_ENTRY")) {
      return jsonError(
        `Nama section "${parsed.data.name}" sudah digunakan di Master Section.`,
        409
      );
    }
    console.error("[PUT /api/survey/admin/categories/[id]] Error:", err);
    return jsonError("Gagal memperbarui section survey.", 500);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const id = parsePositiveIntId(rawId);
  if (!id) return jsonError("ID section tidak valid.", 400);

  try {
    const existing = await findSurveyCategoryById(id);
    if (!existing) return jsonError("Section tidak ditemukan.", 404);

    if (existing.questionCount > 0) {
      return jsonError(
        "Section ini masih memiliki pertanyaan di Bank Pertanyaan dan tidak dapat dihapus.",
        409
      );
    }

    if (existing.usageCount > 0) {
      return jsonError(
        "Section ini masih dipilih pada Survey aktif. Lepaskan dari Survey terlebih dahulu sebelum menghapus.",
        409
      );
    }

    await deleteSurveyCategory(id);
    return jsonOk({ id }, "Section survey berhasil dihapus.", 200);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_ROW_IS_REFERENCED_2")) {
      return jsonError(
        "Section masih digunakan oleh Survey atau Bank Pertanyaan.",
        409
      );
    }
    console.error("[DELETE /api/survey/admin/categories/[id]] Error:", err);
    return jsonError("Gagal menghapus section survey.", 500);
  }
}
