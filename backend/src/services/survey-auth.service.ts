import { signAuthToken, type RoleGroup } from "@/lib/jwt";
import type { LoginRequestInput } from "@/schemas/auth.schema";
import { AuthServiceError, type LoginResult } from "@/services/auth.service";

const DEFAULT_TOKEN_TTL_SECONDS = 60 * 60 * 8; // 8 jam
const REMEMBER_ME_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari
const CAMPUS_TIMEOUT_MS = 12000;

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
): Promise<LoginResult> {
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

  const sources = [userJson, dataJson, rootJson];
  const fullName =
    pickString(sources, [
      "nama",
      "nama_lengkap",
      "full_name",
      "fullName",
      "name",
      "nama_mahasiswa",
      "nama_dosen",
    ]) || input.identifier;

  const username =
    pickString(sources, ["username", "nim", "nidn", "user"]) || input.identifier;
  const nidn = pickString(sources, ["nidn", "nim", "nip"]);
  const email = pickString(sources, ["email"]);

  const surveyRole: RoleGroup = {
    id: 0,
    code: "SURVEY",
    name: "Responden Survey",
    defaultRoute: "/survey/dashboard",
    isPrimary: true,
  };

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
      groups: ["SURVEY"],
      roles: [surveyRole],
      activeRole: "SURVEY",
      redirectTo: "/survey/dashboard",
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
    groups: ["SURVEY"],
    roles: [surveyRole],
    activeRole: "SURVEY",
    redirectTo: "/survey/dashboard",
  };
}
