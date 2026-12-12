import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { parsePositiveIntId } from "@/lib/auth-guard";
import { requireSurveyAdminSession } from "@/lib/survey-guard";
import {
  findSurveyFormById,
  setSurveyFormPublished,
} from "@/repositories/survey-admin.repository";
import { publishSurveySchema } from "@/schemas/survey.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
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

  const parsed = publishSurveySchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError("Payload publikasi tidak valid.", 400);
  }

  try {
    const existing = await findSurveyFormById(id);
    if (!existing) return jsonError("Survey tidak ditemukan.", 404);

    if (parsed.data.isPublished && existing.targetRoles.length === 0) {
      return jsonError(
        "Pilih minimal 1 Target Role penerima survey terlebih dahulu sebelum mempublikasikan.",
        400
      );
    }

    if (
      parsed.data.isPublished &&
      (existing.sectionCount === 0 || existing.questionCount === 0)
    ) {
      return jsonError(
        "Pilih minimal 1 Section yang sudah memiliki pertanyaan aktif sebelum mempublikasikan survey ini.",
        400
      );
    }

    const hasKrsLoopSection = existing.sections.some((s) => s.isKrsLoop);
    if (
      parsed.data.isPublished &&
      hasKrsLoopSection &&
      !existing.campusSkemaKrsId
    ) {
      return jsonError(
        "Survey ini memiliki Section Berulang per KRS (EDOM). Pilih Skema KRS / Tahun Ajaran terlebih dahulu sebelum mempublikasikan.",
        400
      );
    }

    const updated = await setSurveyFormPublished(id, parsed.data.isPublished);
    return jsonOk(
      updated,
      parsed.data.isPublished
        ? "Survey berhasil dipublikasikan ke responden."
        : "Publikasi survey ditarik kembali ke Draft.",
      200
    );
  } catch (err) {
    console.error("[PATCH /api/survey/admin/surveys/[id]/publish] Error:", err);
    return jsonError("Gagal mengubah status publikasi survey.", 500);
  }
}
