import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { parsePositiveIntId, requireAdminSession } from "@/lib/auth-guard";
import { hashPassword } from "@/lib/password";
import { updateAdminUserPassword } from "@/repositories/admin-users.repository";
import { changePasswordSchema } from "@/schemas/admin.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const guard = await requireAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const targetUserId = parsePositiveIntId(rawId);
  if (!targetUserId) {
    return jsonError("ID akun tidak valid.", 400);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Payload JSON tidak valid.", 400);
  }

  const parsed = changePasswordSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi kata sandi baru gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  try {
    const newHash = await hashPassword(parsed.data.newPassword);
    const updated = await updateAdminUserPassword(targetUserId, newHash);
    if (!updated) {
      return jsonError("Akun pengguna tidak ditemukan.", 404);
    }
    return jsonOk(
      { id: targetUserId },
      "Kata sandi akun berhasil diperbarui.",
      200
    );
  } catch (err) {
    console.error("[PATCH /api/admin/users/[id]/password] Error:", err);
    return jsonError("Gagal memperbarui kata sandi akun.", 500);
  }
}
