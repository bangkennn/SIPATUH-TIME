import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { isMysqlErrorCode, parsePositiveIntId } from "@/lib/auth-guard";
import { CAMPUS_TOKEN_COOKIE_NAME } from "@/lib/jwt";
import { requireSurveySession } from "@/lib/survey-guard";
import {
  submitRespondentSurvey,
  SurveySubmissionError,
} from "@/repositories/survey-respondent.repository";
import { submitSurveySchema } from "@/schemas/survey.schema";

type RouteContext = { params: Promise<{ surveyId: string }> };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const guard = await requireSurveySession(request);
  if (!guard.ok) return guard.response;

  const { surveyId: rawSurveyId } = await context.params;
  const surveyId = parsePositiveIntId(rawSurveyId);
  if (!surveyId) return jsonError("ID survey tidak valid.", 400);

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Payload JSON tidak valid.", 400);
  }

  const parsed = submitSurveySchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi jawaban survey gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  const campusToken =
    request.cookies.get(CAMPUS_TOKEN_COOKIE_NAME)?.value?.trim() || "";

  try {
    const result = await submitRespondentSurvey({
      surveyId,
      username: guard.username,
      fullName: guard.fullName,
      primaryRespondentRole: guard.primaryRespondentRole,
      respondentRoles: guard.respondentRoles,
      campusToken,
      input: parsed.data,
    });
    return jsonOk(
      result,
      "Terima kasih! Seluruh jawaban survey Anda berhasil disimpan.",
      201
    );
  } catch (err) {
    if (err instanceof SurveySubmissionError) {
      return jsonError(err.message, err.statusCode);
    }
    if (isMysqlErrorCode(err, "ER_DUP_ENTRY")) {
      return jsonError(
        "Anda sudah mengisi survey ini dan tidak dapat mengisi ulang.",
        409
      );
    }
    console.error("[POST /api/survey/my-surveys/[surveyId]/submit] Error:", err);
    return jsonError("Gagal menyimpan jawaban survey.", 500);
  }
}
