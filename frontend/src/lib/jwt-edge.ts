import { jwtVerify, type JWTPayload } from "jose";

export const AUTH_COOKIE_NAME = "sipatuh_token";

export interface JwtRoleClaim {
  id: number;
  code: string;
  name: string;
  defaultRoute: string;
  isPrimary: boolean;
}

export interface EdgeAuthClaims extends JWTPayload {
  sub: string;
  username: string;
  groups: string[];
  roles?: JwtRoleClaim[];
  activeRole: string;
  redirectTo: string;
}

export async function verifySessionCookie(
  token: string
): Promise<EdgeAuthClaims | null> {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret),
      {
        issuer: process.env.JWT_ISSUER || "sipatuh-spmi-stmik-time",
        audience: process.env.JWT_AUDIENCE || "sipatuh-web",
        algorithms: ["HS256"],
      }
    );

    if (
      typeof payload.sub !== "string" ||
      !Array.isArray(payload.groups) ||
      typeof payload.redirectTo !== "string"
    ) {
      return null;
    }

    return payload as EdgeAuthClaims;
  } catch {
    return null;
  }
}
