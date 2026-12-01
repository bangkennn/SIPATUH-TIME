import {
  signAuthToken,
  verifyAuthToken,
  type RoleGroup,
} from "@/lib/jwt";
import { verifyPassword } from "@/lib/password";
import {
  findActiveRolesByUserId,
  findUserByIdentifier,
  findUserSessionStateById,
  incrementUserTokenVersion,
  updateLastLoginAt,
} from "@/repositories/auth.repository";
import type { LoginRequestInput } from "@/schemas/auth.schema";

const DEFAULT_TOKEN_TTL_SECONDS = 60 * 60 * 8; // 8 jam
const REMEMBER_ME_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari
// Hash bcrypt dummy valid (10 rounds) untuk menjaga waktu respons konstan saat user tidak ditemukan
const DUMMY_BCRYPT_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8K4f3G9Z9s8jM4B9N8wK2qT5yH6L7e";

export class AuthServiceError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "AuthServiceError";
    this.statusCode = statusCode;
  }
}

export interface AuthUserDto {
  id: number;
  nidn: string | null;
  username: string;
  fullName: string;
  email: string | null;
}

export interface LoginResult {
  token: string;
  tokenType: "Bearer";
  expiresInSeconds: number;
  user: AuthUserDto;
  groups: string[];
  roles: RoleGroup[];
  activeRole: string;
  redirectTo: string;
}

export interface SessionResult {
  user: AuthUserDto;
  groups: string[];
  roles: RoleGroup[];
  activeRole: string;
  redirectTo: string;
}

export async function loginWithCredentials(
  input: LoginRequestInput
): Promise<LoginResult> {
  const user = await findUserByIdentifier(input.identifier);
  if (!user) {
    await verifyPassword(input.password, DUMMY_BCRYPT_HASH);
    throw new AuthServiceError(
      "NIDN / Nama Pengguna atau kata sandi salah.",
      401
    );
  }

  const isPasswordValid = await verifyPassword(
    input.password,
    user.passwordHash
  );
  if (!isPasswordValid) {
    throw new AuthServiceError(
      "NIDN / Nama Pengguna atau kata sandi salah.",
      401
    );
  }

  if (!user.isActive) {
    throw new AuthServiceError(
      "Akun Anda saat ini nonaktif. Hubungi Administrator SPMI.",
      403
    );
  }

  const roles = await findActiveRolesByUserId(user.id);
  if (roles.length === 0) {
    throw new AuthServiceError(
      "Akun belum memiliki role/group aktif. Hubungi Administrator SPMI.",
      403
    );
  }

  const primaryRole = roles.find((r) => r.isPrimary) ?? roles[0];
  const groups = roles.map((r) => r.code);
  const redirectTo = primaryRole.defaultRoute;
  const expiresInSeconds = input.rememberMe
    ? REMEMBER_ME_TOKEN_TTL_SECONDS
    : DEFAULT_TOKEN_TTL_SECONDS;

  const token = await signAuthToken(
    {
      sub: String(user.id),
      username: user.username,
      nidn: user.nidn,
      name: user.fullName,
      email: user.email,
      groups,
      roles,
      activeRole: primaryRole.code,
      redirectTo,
      tv: user.tokenVersion,
    },
    expiresInSeconds
  );

  await updateLastLoginAt(user.id);

  return {
    token,
    tokenType: "Bearer",
    expiresInSeconds,
    user: {
      id: user.id,
      nidn: user.nidn,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
    },
    groups,
    roles,
    activeRole: primaryRole.code,
    redirectTo,
  };
}

export async function getSessionFromJwt(token: string): Promise<SessionResult> {
  try {
    const claims = await verifyAuthToken(token);
    const isSurveySession = claims.sub.startsWith("survey:");

    if (isSurveySession) {
      return {
        user: {
          id: 0,
          nidn: claims.nidn ?? null,
          username: claims.username,
          fullName: claims.name,
          email: claims.email ?? null,
        },
        groups: claims.groups,
        roles: Array.isArray(claims.roles) ? claims.roles : [],
        activeRole: claims.activeRole,
        redirectTo:
          claims.redirectTo.startsWith("/") &&
          !claims.redirectTo.startsWith("//")
            ? claims.redirectTo
            : "/survey/dashboard",
      };
    }

    const userId = Number(claims.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AuthServiceError("Sesi tidak valid.", 401);
    }

    const dbUser = await findUserSessionStateById(userId);
    if (!dbUser || !dbUser.isActive) {
      throw new AuthServiceError("Akun tidak ditemukan atau telah dinonaktifkan.", 401);
    }

    if (typeof claims.tv !== "number" || claims.tv !== dbUser.tokenVersion) {
      throw new AuthServiceError(
        "Sesi telah dicabut. Silakan login kembali.",
        401
      );
    }

    const activeRoles = await findActiveRolesByUserId(userId);
    if (activeRoles.length === 0) {
      throw new AuthServiceError("Akun tidak memiliki role aktif.", 403);
    }

    const primaryRole = activeRoles.find((r) => r.isPrimary) ?? activeRoles[0];

    return {
      user: {
        id: dbUser.id,
        nidn: dbUser.nidn,
        username: dbUser.username,
        fullName: dbUser.fullName,
        email: dbUser.email,
      },
      groups: activeRoles.map((r) => r.code),
      roles: activeRoles,
      activeRole: primaryRole.code,
      redirectTo: primaryRole.defaultRoute,
    };
  } catch (err) {
    if (err instanceof AuthServiceError) throw err;
    throw new AuthServiceError(
      "Sesi tidak valid atau telah kedaluwarsa.",
      401
    );
  }
}

export async function revokeSessionByToken(token: string): Promise<void> {
  try {
    const claims = await verifyAuthToken(token);
    if (claims.sub.startsWith("survey:")) return;
    const userId = Number(claims.sub);
    if (Number.isInteger(userId) && userId > 0) {
      await incrementUserTokenVersion(userId);
    }
  } catch {
    // Abaikan jika token sudah expired/tidak valid saat logout
  }
}
