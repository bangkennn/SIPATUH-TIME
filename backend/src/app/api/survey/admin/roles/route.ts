import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonOk } from "@/lib/api-response";
import { CAMPUS_TOKEN_COOKIE_NAME } from "@/lib/jwt";
import { requireSurveyAdminSession } from "@/lib/survey-guard";

export interface CampusRoleDto {
  id: number;
  code: string;
  label: string;
  description: string | null;
}

const FALLBACK_CAMPUS_ROLES: CampusRoleDto[] = [
  { id: 2, code: "mahasiswa", label: "Mahasiswa", description: null },
  { id: 6, code: "dosen", label: "Dosen", description: null },
  { id: 4, code: "prodi", label: "Prodi", description: null },
  { id: 3, code: "keuangan", label: "Keuangan", description: null },
  { id: 5, code: "marketing", label: "Marketing", description: null },
  { id: 1, code: "administrator", label: "Administrator", description: null },
];

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 menit
const CAMPUS_ROLES_TIMEOUT_MS = 8000;

let cachedRoles: { data: CampusRoleDto[]; expiresAt: number } | null = null;

function formatRoleLabel(code: string): string {
  return code
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function normalizeCampusRolesPayload(raw: unknown): CampusRoleDto[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: CampusRoleDto[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const rawRole = typeof rec.role === "string" ? rec.role.trim() : "";
    const code = rawRole.toLowerCase();
    if (!code || !/^[a-z0-9_-]{2,50}$/.test(code) || seen.has(code)) continue;
    seen.add(code);

    const id =
      typeof rec.id === "number" && Number.isFinite(rec.id)
        ? rec.id
        : result.length + 1;
    const description =
      typeof rec.keterangan === "string" && rec.keterangan.trim().length > 0
        ? rec.keterangan.trim()
        : null;

    result.push({
      id,
      code,
      label: formatRoleLabel(code),
      description,
    });
  }

  return result;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function GET(request: NextRequest) {
  const guard = await requireSurveyAdminSession(request);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "1";

  if (!forceRefresh && cachedRoles && cachedRoles.expiresAt > Date.now()) {
    return jsonOk(
      { roles: cachedRoles.data, source: "campus_api" as const },
      "Daftar role kampus dimuat dari cache.",
      200
    );
  }

  const campusToken =
    request.cookies.get(CAMPUS_TOKEN_COOKIE_NAME)?.value?.trim() || "";

  if (!campusToken) {
    return jsonOk(
      { roles: FALLBACK_CAMPUS_ROLES, source: "fallback" as const },
      "Daftar role kampus menggunakan daftar bawaan (silakan login ulang untuk sinkronisasi langsung dari portal kampus).",
      200
    );
  }

  const rolesUrl =
    process.env.CAMPUS_SURVEY_ROLES_URL ||
    "https://portal.stmik-time.ac.id/rest/api/roles";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CAMPUS_ROLES_TIMEOUT_MS);

  try {
    const res = await fetch(rolesUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${campusToken}`,
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      return jsonOk(
        { roles: FALLBACK_CAMPUS_ROLES, source: "fallback" as const },
        "Gagal menyinkronkan dari portal kampus, menampilkan daftar role bawaan.",
        200
      );
    }

    const rawJson: unknown = await res.json();
    const normalized = normalizeCampusRolesPayload(rawJson);

    if (normalized.length === 0) {
      return jsonOk(
        { roles: FALLBACK_CAMPUS_ROLES, source: "fallback" as const },
        "Respon role kampus kosong, menampilkan daftar role bawaan.",
        200
      );
    }

    cachedRoles = {
      data: normalized,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    return jsonOk(
      { roles: normalized, source: "campus_api" as const },
      "Daftar role kampus berhasil dimuat dari portal kampus.",
      200
    );
  } catch (err) {
    console.error("[GET /api/survey/admin/roles] Fallback triggered:", err);
    return jsonOk(
      { roles: FALLBACK_CAMPUS_ROLES, source: "fallback" as const },
      "Koneksi ke portal kampus tidak tersedia, menampilkan daftar role bawaan.",
      200
    );
  } finally {
    clearTimeout(timer);
  }
}
