import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import {
  isMysqlErrorCode,
  parsePositiveIntId,
  requireAdminSession,
} from "@/lib/auth-guard";
import {
  deleteAdminGroup,
  findAdminGroupById,
  updateAdminGroup,
} from "@/repositories/admin-groups.repository";
import { groupPayloadSchema } from "@/schemas/admin.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const guard = await requireAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const groupId = parsePositiveIntId(rawId);
  if (!groupId) {
    return jsonError("ID group tidak valid.", 400);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Payload JSON tidak valid.", 400);
  }

  const parsed = groupPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi data group gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  try {
    const existing = await findAdminGroupById(groupId);
    if (!existing) {
      return jsonError("Group tidak ditemukan.", 404);
    }

    if (
      existing.code === "ADMIN_SPMI" &&
      (parsed.data.code !== "ADMIN_SPMI" || !parsed.data.isActive)
    ) {
      return jsonError(
        "Group inti ADMIN_SPMI tidak dapat diubah kodenya atau dinonaktifkan.",
        400
      );
    }

    const updated = await updateAdminGroup(groupId, parsed.data);
    return jsonOk(updated, "Data group berhasil diperbarui.", 200);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_DUP_ENTRY")) {
      return jsonError(
        `Kode group "${parsed.data.code}" sudah digunakan group lain.`,
        409
      );
    }
    console.error("[PUT /api/admin/groups/[id]] Error:", err);
    return jsonError("Gagal memperbarui data group.", 500);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const guard = await requireAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const groupId = parsePositiveIntId(rawId);
  if (!groupId) {
    return jsonError("ID group tidak valid.", 400);
  }

  try {
    const existing = await findAdminGroupById(groupId);
    if (!existing) {
      return jsonError("Group tidak ditemukan.", 404);
    }

    if (existing.code === "ADMIN_SPMI") {
      return jsonError("Group inti ADMIN_SPMI tidak dapat dihapus.", 400);
    }

    if (existing.userCount > 0) {
      return jsonError(
        `Group "${existing.name}" masih digunakan oleh ${existing.userCount} akun. Pindahkan atau hapus group dari akun terkait terlebih dahulu.`,
        409
      );
    }

    await deleteAdminGroup(groupId);
    return jsonOk({ id: groupId }, "Group berhasil dihapus.", 200);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_ROW_IS_REFERENCED_2")) {
      return jsonError(
        "Group masih digunakan oleh akun aktif dan tidak dapat dihapus.",
        409
      );
    }
    console.error("[DELETE /api/admin/groups/[id]] Error:", err);
    return jsonError("Gagal menghapus group.", 500);
  }
}
