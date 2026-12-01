import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonError, jsonOk } from "@/lib/api-response";
import { isMysqlErrorCode, requireAdminSession } from "@/lib/auth-guard";
import {
  createAdminGroup,
  listAdminGroups,
} from "@/repositories/admin-groups.repository";
import { groupPayloadSchema } from "@/schemas/admin.schema";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function GET(request: NextRequest) {
  const guard = await requireAdminSession(request);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") ?? undefined;
  const onlyActive = searchParams.get("onlyActive") === "true";

  try {
    const groups = await listAdminGroups({ search, onlyActive });
    return jsonOk(groups, "Daftar groups berhasil dimuat.", 200);
  } catch (err) {
    console.error("[GET /api/admin/groups] Error:", err);
    return jsonError("Gagal memuat daftar groups.", 500);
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

  const parsed = groupPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      "Validasi data group gagal.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  try {
    const created = await createAdminGroup(parsed.data);
    return jsonOk(created, "Group baru berhasil ditambahkan.", 201);
  } catch (err) {
    if (isMysqlErrorCode(err, "ER_DUP_ENTRY")) {
      return jsonError(
        `Kode group "${parsed.data.code}" sudah terdaftar.`,
        409
      );
    }
    console.error("[POST /api/admin/groups] Error:", err);
    return jsonError("Gagal menambahkan group baru.", 500);
  }
}
