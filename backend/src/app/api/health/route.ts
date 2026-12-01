import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      success: true,
      service: "spmi-stmik-time-backend",
      status: "ok",
    },
    { status: 200 }
  );
}
