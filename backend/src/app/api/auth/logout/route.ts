import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, jsonOk } from "@/lib/api-response";
import { extractAuthToken, validateMutationOrigin } from "@/lib/auth-guard";
import { AUTH_COOKIE_NAME, CAMPUS_TOKEN_COOKIE_NAME } from "@/lib/jwt";
import { revokeSessionByToken } from "@/services/auth.service";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(),
  });
}

export async function POST(request: NextRequest) {
  const originError = validateMutationOrigin(request);
  if (originError) return originError;

  const token = extractAuthToken(request);
  if (token) {
    await revokeSessionByToken(token);
  }

  const response = jsonOk({ loggedOut: true }, "Logout berhasil.", 200);
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set({
    name: CAMPUS_TOKEN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
