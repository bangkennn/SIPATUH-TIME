import { NextResponse } from "next/server";

export function getCorsHeaders(): Record<string, string> {
  const configured = (process.env.FRONTEND_ORIGIN || "http://localhost:3000")
    .split(",")
    .map((item) => item.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  const origin = configured[0] || "http://localhost:3000";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export function jsonOk<T>(
  data: T,
  message = "OK",
  status = 200
): NextResponse {
  return NextResponse.json(
    {
      success: true,
      message,
      data,
    },
    {
      status,
      headers: getCorsHeaders(),
    }
  );
}

export function jsonError(
  message: string,
  status = 400,
  errors?: Record<string, string[]>
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      message,
      ...(errors ? { errors } : {}),
    },
    {
      status,
      headers: getCorsHeaders(),
    }
  );
}
