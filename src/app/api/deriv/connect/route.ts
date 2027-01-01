import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const REDIRECT_URI = "https://vantex-kingtech49.vercel.app/api/deriv/callback";

function base64url(value: Buffer) {
  return value.toString("base64").replace(/=/g, "").replace(/\\+/g, "-").replace(/\\//g, "_");
}

export async function GET(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL("/auth?next=/dashboard", request.url));
  }

  const clientId = process.env.DERIV_CLIENT_ID || process.env.DERIV_APP_ID;
  if (!clientId) {
    return NextResponse.redirect(new URL("/dashboard?deriv=configuration", request.url));
  }

  const verifier = base64url(randomBytes(48));
  const state = base64url(randomBytes(32));
  const challenge = base64url(createHash("sha256").update(verifier).digest());

  const authUrl = new URL("https://auth.deriv.com/oauth2/auth");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
  authUrl.searchParams.set("scope", "trade account_manage");
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authUrl);
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set("vantex_deriv_verifier", verifier, {
    httpOnly: true, secure, sameSite: "lax", path: "/api/deriv/callback", maxAge: 600,
  });
  response.cookies.set("vantex_deriv_state", state, {
    httpOnly: true, secure, sameSite: "lax", path: "/api/deriv/callback", maxAge: 600,
  });
  return response;
}
