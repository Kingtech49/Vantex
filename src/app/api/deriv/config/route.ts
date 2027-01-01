import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const appId = process.env.DERIV_MARKET_APP_ID;
  if (!appId || !/^\\d+$/.test(appId)) {
    return NextResponse.json(
      { error: "Deriv market feed needs its numeric App ID. OAuth account linking uses a separate Client ID." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json({ appId }, { headers: { "Cache-Control": "no-store" } });
}
