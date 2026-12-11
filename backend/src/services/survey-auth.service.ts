import { signAuthToken, type RoleGroup } from "@/lib/jwt";
import type { LoginRequestInput } from "@/schemas/auth.schema";
import { AuthServiceError, type LoginResult } from "@/services/auth.service";

const DEFAULT_TOKEN_TTL_SECONDS = 60 * 60 * 8; // 8 jam
const REMEMBER_ME_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari
const CAMPUS_TIMEOUT_MS = 12000;

interface DevSurveyAccount {
  username: string;
  fullName: string;
  nidn: string | null;
  email: string;
  role: string;
}

const DEV_SURVEY_ACCOUNTS: Record<string, DevSurveyAccount> = {
  "dev.dosen": {
    username: "dev.dosen",
    fullName: "Dosen Uji Lokal",
    nidn: "0199000001",
    email: "dev.dosen@stmik-time.local",
    role: "dosen",
  },
  "dev.mahasiswa": {
    username: "dev.mahasiswa",
    fullName: "Mahasiswa Uji Lokal",
    nidn: null,
    email: "dev.mahasiswa@stmik-time.local",
    role: "mahasiswa",
  },
  "dev.prodi": {
    username: "dev.prodi",
    fullName: "Prodi Uji Lokal",
    nidn: null,
    email: "dev.prodi@stmik-time.local",
    role: "prodi",
  },
  "dev.keuangan": {
    username: "dev.keuangan",
    fullName: "Keuangan Uji Lokal",
    nidn: null,
    email: "dev.keuangan@stmik-time.local",
    role: "keuangan",
  },
  "dev.marketing": {
    username: "dev.marketing",
    fullName: "Marketing Uji Lokal",
    nidn: null,
    email: "dev.marketing@stmik-time.local",
    role: "marketing",
  },
};

const DEV_SURVEY_PASSWORD = process.env.SURVEY_DEV_PASSWORD || "dev123";

interface ParsedCampusBody {
  rawText: string;
  json: Record<string, unknown> | null;
}

async function safeParseResponse(res: Response): Promise<ParsedCampusBody> {
  const rawText = (await res.text()).trim();
  if (!rawText) {
    return { rawText: "", json: null };
  }
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { rawText, json: parsed as Record<string, unknown> };
    }
    return { rawText, json: null };
  } catch {
    return { rawText, json: null };
  }
}

function pickString(
  sources: Array<Record<string, unknown> | null | undefined>,
  keys: string[]
): string | null {
  for (const src of sources) {
    if (!src) continue;
    for (const key of keys) {
      const val = src[key];
      if (typeof val === "string" && val.trim().length > 0) {
        return val.trim();
      }
      if (typeof val === "number" && Number.isFinite(val)) {
        return String(val);
      }
    }
  }
  return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function decodeJwtPayloadUnsafe(token: unknown): Record<string, unknown> | null {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const jsonText = Buffer.from(parts[1], "base64url").toString("utf8");
    const parsed: unknown = JSON.parse(jsonText);
    return asRecord(parsed);
  } catch {
    return null;
  }
}

function extractStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function toSafeRoleSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!cleaned || cleaned === "admin" || cleaned === "administrator") {
    return "umum";
  }
  return cleaned;
}

function formatRoleTitle(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export interface SurveyLoginResult extends LoginResult {
  campusToken: string | null;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CAMPUS_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function loginSurveyViaCampusApi(
  input: LoginRequestInput
): Promise<SurveyLoginResult> {
  // Akun simulasi lokal khusus development (opt-in ganda, otomatis nonaktif di production)
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_SURVEY_DEV_ACCOUNTS === "true"
  ) {
    const devAccount =
      DEV_SURVEY_ACCOUNTS[input.identifier.trim().toLowerCase()];
    if (devAccount) {
      if (input.password !== DEV_SURVEY_PASSWORD) {
        throw new AuthServiceError(
          "Kata sandi akun uji lokal tidak valid.",
          401
        );
      }

      const roleSlug = toSafeRoleSlug(devAccount.role);
      const primaryRole: RoleGroup = {
        id: 0,
        code: "SURVEY",
        name: `Responden ${formatRoleTitle(roleSlug)}`,
        defaultRoute: `/survey/${roleSlug}/dashboard`,
        isPrimary: true,
      };
      const groups = ["SURVEY", roleSlug];
      const expiresInSeconds = input.rememberMe
        ? REMEMBER_ME_TOKEN_TTL_SECONDS
        : DEFAULT_TOKEN_TTL_SECONDS;

      const token = await signAuthToken(
        {
          sub: `survey:${devAccount.username}`,
          username: devAccount.username,
          nidn: devAccount.nidn,
          name: devAccount.fullName,
          email: devAccount.email,
          groups,
          roles: [primaryRole],
          activeRole: primaryRole.code,
          redirectTo: primaryRole.defaultRoute,
        },
        expiresInSeconds
      );

      return {
        token,
        tokenType: "Bearer",
        expiresInSeconds,
        user: {
          id: 0,
          nidn: devAccount.nidn,
          username: devAccount.username,
          fullName: devAccount.fullName,
          email: devAccount.email,
        },
        groups,
        roles: [primaryRole],
        activeRole: primaryRole.code,
        redirectTo: primaryRole.defaultRoute,
        campusToken: null,
      };
    }
  }

  const baseUrl =
    process.env.CAMPUS_SURVEY_LOGIN_URL ||
    "https://portal.stmik-time.ac.id/rest/api/login/";

  let campusRes: Response;
  try {
    // Kirim kredensial melalui body POST JSON agar kata sandi tidak pernah terekspos di URL/access log
    const postUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
    campusRes = await fetchWithTimeout(postUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        username: input.identifier,
        password: input.password,
      }),
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new AuthServiceError(
        "Koneksi ke web service kampus melebihi batas waktu. Silakan coba lagi.",
        504
      );
    }
    throw new AuthServiceError(
      "Tidak dapat terhubung ke web service login kampus.",
      502
    );
  }

  const parsed = await safeParseResponse(campusRes);
  const rootJson = parsed.json;
  const dataJson = asRecord(rootJson?.data);
  const userJson = asRecord(rootJson?.user) ?? asRecord(dataJson?.user);

  const explicitFailure =
    rootJson?.success === false ||
    rootJson?.status === false ||
    rootJson?.status === "error" ||
    rootJson?.status === "fail";

  if (!campusRes.ok || explicitFailure) {
    const campusMessage =
      pickString([rootJson, dataJson], ["message", "error", "msg"]) ||
      (parsed.rawText.length > 0 && parsed.rawText.length <= 200
        ? parsed.rawText
        : null) ||
      "Username/NIM/NIDN atau kata sandi tidak valid pada portal kampus.";

    const status =
      campusRes.status === 400 || campusRes.status === 401
        ? 401
        : campusRes.status >= 500
          ? 502
          : 401;

    throw new AuthServiceError(campusMessage, status);
  }

  const rawCampusToken =
    typeof rootJson?.token === "string"
      ? rootJson.token.trim()
      : typeof dataJson?.token === "string"
        ? dataJson.token.trim()
        : null;

  const campusJwtPayload = decodeJwtPayloadUnsafe(rawCampusToken);

  const sources = [userJson, dataJson, campusJwtPayload, rootJson];
  const fullName =
    pickString(sources, [
      "nama",
      "nama_lengkap",
      "full_name",
      "fullName",
      "name",
      "nama_mahasiswa",
      "nama_dosen",
      "upn",
    ]) || input.identifier;

  const username =
    pickString(sources, ["upn", "username", "nim", "nidn", "user"]) ||
    input.identifier;
  const nidn = pickString(sources, ["nidn", "nim", "nip"]);
  const email = pickString(sources, ["email"]);

  const campusGroups = extractStringArray(
    campusJwtPayload?.groups ?? rootJson?.groups ?? dataJson?.groups
  );
  const normalizedCampusGroups = Array.from(
    new Set(campusGroups.map((g) => g.toLowerCase()))
  );
  const isCampusAdministrator = normalizedCampusGroups.includes("administrator");
  const primaryCampusRole = toSafeRoleSlug(normalizedCampusGroups[0] ?? "umum");

  const primaryRole: RoleGroup = isCampusAdministrator
    ? {
        id: 0,
        code: "SURVEY_ADMIN",
        name: "Administrator Survey",
        defaultRoute: "/survey/admin/dashboard",
        isPrimary: true,
      }
    : {
        id: 0,
        code: "SURVEY",
        name: `Responden ${formatRoleTitle(primaryCampusRole)}`,
        defaultRoute: `/survey/${primaryCampusRole}/dashboard`,
        isPrimary: true,
      };

  const groups = isCampusAdministrator
    ? Array.from(new Set(["SURVEY", "SURVEY_ADMIN", ...normalizedCampusGroups]))
    : Array.from(
        new Set(["SURVEY", primaryCampusRole, ...normalizedCampusGroups])
      );
  const activeRole = primaryRole.code;
  const redirectTo = primaryRole.defaultRoute;

  const expiresInSeconds = input.rememberMe
    ? REMEMBER_ME_TOKEN_TTL_SECONDS
    : DEFAULT_TOKEN_TTL_SECONDS;

  const token = await signAuthToken(
    {
      sub: `survey:${username}`,
      username,
      nidn,
      name: fullName,
      email,
      groups,
      roles: [primaryRole],
      activeRole,
      redirectTo,
    },
    expiresInSeconds
  );

  return {
    token,
    tokenType: "Bearer",
    expiresInSeconds,
    user: {
      id: 0,
      nidn,
      username,
      fullName,
      email,
    },
    groups,
    roles: [primaryRole],
    activeRole,
    redirectTo,
    campusToken: rawCampusToken,
  };
}
