import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { isMysqlErrorCode, parsePositiveIntId } from "@/lib/auth-guard";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import {
  deleteSurveyForm,
  findSurveyFormById,
  updateSurveyForm,
} from "@/repositories/survey-admin.repository";
import { surveyFormSchema } from "@/schemas/survey.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const id = parsePositiveIntId(rawId);
  if (!id) return jsonError("ID survey tidak valid.", 400);

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Payload JSON tidak valid.", 400);
  }

  const parsed = surveyFormSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi data survey gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  try {
    const updated = await updateSurveyForm(id, parsed.data);
    if (!updated) return jsonError("Survey tidak ditemukan.", 404);
    return jsonOk(updated, "Survey berhasil diperbarui.", 200);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_DUP_ENTRY")) {
      return jsonError(
        `Judul survey "${parsed.data.title}" sudah digunakan.`,
        409
      );
    }
    if (isMysqlErrorCode(err, "ER_NO_REFERENCED_ROW_2")) {
      return jsonError(
        "Salah satu Section yang dipilih tidak ditemukan.",
        400
      );
    }
    console.error("[PUT /api/survey/admin/surveys/[id]] Error:", err);
    return jsonError("Gagal memperbarui survey.", 500);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const id = parsePositiveIntId(rawId);
  if (!id) return jsonError("ID survey tidak valid.", 400);

  try {
    const existing = await findSurveyFormById(id);
    if (!existing) return jsonError("Survey tidak ditemukan.", 404);

    if (existing.responseCount > 0) {
      return jsonError(
        "Survey ini sudah memiliki record responden dan tidak dapat dihapus.",
        409
      );
    }

    await deleteSurveyForm(id);
    return jsonOk({ id }, "Survey berhasil dihapus.", 200);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_ROW_IS_REFERENCED_2")) {
      return jsonError(
        "Survey masih memiliki pertanyaan atau record responden.",
        409
      );
    }
    console.error("[DELETE /api/survey/admin/surveys/[id]] Error:", err);
    return jsonError("Gagal menghapus survey.", 500);
  }
}
