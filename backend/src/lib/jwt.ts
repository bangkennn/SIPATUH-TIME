import { SignJWT, jwtVerify, type JWTPayload } from "jose";

export const AUTH_COOKIE_NAME = "sipatuh_token";
export const CAMPUS_TOKEN_COOKIE_NAME = "sipatuh_campus_token";

export interface RoleGroup {
  id: number;
  code: string;
  name: string;
  defaultRoute: string;
  isPrimary: boolean;
}

export interface AuthTokenClaims {
  sub: string;
  username: string;
  nidn: string | null;
  name: string;
  email: string | null;
  groups: string[];
  roles: RoleGroup[];
  activeRole: string;
  redirectTo: string;
  tv?: number;
}

export type VerifiedAuthToken = JWTPayload & AuthTokenClaims;

function getJwtConfig() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET belum dikonfigurasi atau panjangnya kurang dari 32 karakter."
    );
  }

  return {
    secretKey: new TextEncoder().encode(secret),
    issuer: process.env.JWT_ISSUER || "sipatuh-spmi-stmik-time",
    audience: process.env.JWT_AUDIENCE || "sipatuh-web",
  };
}

export async function signAuthToken(
  claims: AuthTokenClaims,
  expiresInSeconds: number
): Promise<string> {
  const { secretKey, issuer, audience } = getJwtConfig();

  return new SignJWT({
    username: claims.username,
    nidn: claims.nidn,
    name: claims.name,
    email: claims.email,
    groups: claims.groups,
    roles: claims.roles,
    activeRole: claims.activeRole,
    redirectTo: claims.redirectTo,
    ...(typeof claims.tv === "number" ? { tv: claims.tv } : {}),
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(claims.sub)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expiresInSeconds)
    .sign(secretKey);
}

export async function verifyAuthToken(
  token: string
): Promise<VerifiedAuthToken> {
  const { secretKey, issuer, audience } = getJwtConfig();
  const { payload } = await jwtVerify(token, secretKey, {
    issuer,
    audience,
    algorithms: ["HS256"],
  });

  if (
    typeof payload.sub !== "string" ||
    typeof payload.username !== "string" ||
    !Array.isArray(payload.groups) ||
    typeof payload.activeRole !== "string" ||
    typeof payload.redirectTo !== "string"
  ) {
    throw new Error("Klaim JWT tidak valid.");
  }

  return payload as VerifiedAuthToken;
}
