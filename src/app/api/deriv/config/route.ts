import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const appId = process.env.DERIV_APP_ID;
  if (!appId) return NextResponse.json({ error: "Deriv market connection is not configured." }, { status: 503 });
  return NextResponse.json({ appId }, { headers: { "Cache-Control": "no-store" } });
}
