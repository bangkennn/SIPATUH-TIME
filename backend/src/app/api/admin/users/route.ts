import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { isMysqlErrorCode, requireAdminSession } from "@/lib/auth-guard";
import { hashPassword } from "@/lib/password";
import {
  createAdminUser,
  findValidRoleCodesByIds,
  listAdminUsers,
} from "@/repositories/admin-users.repository";
import { createUserSchema } from "@/schemas/admin.schema";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function GET(request: NextRequest) {
  const guard = await requireAdminSession(request);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const rawStatus = searchParams.get("status");
  const status =
    rawStatus === "inactive" || rawStatus === "all" ? rawStatus : "active";
  const search = searchParams.get("search") ?? undefined;

  try {
    const users = await listAdminUsers({ status, search });
    return jsonOk(users, "Daftar akun berhasil dimuat.", 200);
  } catch (err) {
    console.error("[GET /api/admin/users] Error:", err);
    return jsonError("Gagal memuat daftar akun pengguna.", 500);
  }
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminSession(request);
  if (!guard.ok) return guard.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Payload JSON tidak valid.", 400);
  }

  const parsed = createUserSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi data akun gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  try {
    const uniqueGroupIds = Array.from(new Set(parsed.data.groupIds));
    const validRoles = await findValidRoleCodesByIds(uniqueGroupIds);
    if (validRoles.length !== uniqueGroupIds.length) {
      return jsonError(
        "Salah satu group yang dipilih tidak ditemukan di database.",
        400
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await createAdminUser(parsed.data, passwordHash);
    return jsonOk(created, "Akun pengguna baru berhasil ditambahkan.", 201);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_DUP_ENTRY")) {
      return jsonError(
        "Username, NIDN, atau Email sudah terdaftar pada akun lain.",
        409
      );
    }
    console.error("[POST /api/admin/users] Error:", err);
    return jsonError("Gagal menambahkan akun pengguna baru.", 500);
  }
}
