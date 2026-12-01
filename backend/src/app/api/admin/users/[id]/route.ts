import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import {
  isMysqlErrorCode,
  parsePositiveIntId,
  requireAdminSession,
} from "@/lib/auth-guard";
import {
  deleteAdminUser,
  findAdminUserById,
  findValidRoleCodesByIds,
  updateAdminUser,
} from "@/repositories/admin-users.repository";
import { updateUserSchema } from "@/schemas/admin.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function PUT(request: NextRequest, context: RouteContext) {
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

  const parsed = updateUserSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi data akun gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  try {
    const existing = await findAdminUserById(targetUserId);
    if (!existing) {
      return jsonError("Akun pengguna tidak ditemukan.", 404);
    }

    const uniqueGroupIds = Array.from(new Set(parsed.data.groupIds));
    const validRoles = await findValidRoleCodesByIds(uniqueGroupIds);
    if (validRoles.length !== uniqueGroupIds.length) {
      return jsonError(
        "Salah satu group yang dipilih tidak ditemukan di database.",
        400
      );
    }

    if (targetUserId === guard.userId) {
      if (!parsed.data.isActive) {
        return jsonError(
          "Anda tidak dapat menonaktifkan akun yang sedang Anda gunakan.",
          400
        );
      }
      const keepsAdminRole = validRoles.some((r) => r.code === "ADMIN_SPMI");
      if (!keepsAdminRole) {
        return jsonError(
          "Anda tidak dapat mencabut group ADMIN_SPMI dari akun Anda sendiri.",
          400
        );
      }
    }

    const updated = await updateAdminUser(targetUserId, parsed.data, {
      bumpTokenVersion: targetUserId !== guard.userId,
    });
    return jsonOk(updated, "Data akun pengguna berhasil diperbarui.", 200);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_DUP_ENTRY")) {
      return jsonError(
        "Username, NIDN, atau Email sudah digunakan oleh akun lain.",
        409
      );
    }
    console.error("[PUT /api/admin/users/[id]] Error:", err);
    return jsonError("Gagal memperbarui data akun pengguna.", 500);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const guard = await requireAdminSession(request);
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const targetUserId = parsePositiveIntId(rawId);
  if (!targetUserId) {
    return jsonError("ID akun tidak valid.", 400);
  }

  if (targetUserId === guard.userId) {
    return jsonError(
      "Anda tidak dapat menghapus akun yang sedang Anda gunakan.",
      400
    );
  }

  try {
    const deleted = await deleteAdminUser(targetUserId);
    if (!deleted) {
      return jsonError("Akun pengguna tidak ditemukan.", 404);
    }
    return jsonOk({ id: targetUserId }, "Akun pengguna berhasil dihapus.", 200);
  } catch (err) {
    console.error("[DELETE /api/admin/users/[id]] Error:", err);
    return jsonError("Gagal menghapus akun pengguna.", 500);
  }
}
