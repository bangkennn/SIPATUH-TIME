import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { isMysqlErrorCode } from "@/lib/auth-guard";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import {
  createSurveyForm,
  listSurveyForms,
} from "@/repositories/survey-admin.repository";
import { surveyFormSchema } from "@/schemas/survey.schema";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function GET(request: NextRequest) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  try {
    const surveys = await listSurveyForms();
    return jsonOk(surveys, "Daftar survey berhasil dimuat.", 200);
  } catch (err) {
    console.error("[GET /api/survey/admin/surveys] Error:", err);
    return jsonError("Gagal memuat daftar survey.", 500);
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

  const parsed = surveyFormSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi data survey gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  try {
    const created = await createSurveyForm(parsed.data);
    return jsonOk(created, "Survey baru berhasil dibuat.", 201);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_DUP_ENTRY")) {
      return jsonError(
        `Survey dengan judul "${parsed.data.title}" sudah terdaftar.`,
        409
      );
    }
    if (isMysqlErrorCode(err, "ER_NO_REFERENCED_ROW_2")) {
      return jsonError(
        "Salah satu Section yang dipilih tidak ditemukan.",
        400
      );
    }
    console.error("[POST /api/survey/admin/surveys] Error:", err);
    return jsonError("Gagal membuat survey baru.", 500);
  }
}
