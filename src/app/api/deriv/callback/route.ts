import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { encryptDerivToken } from "@/lib/deriv/crypto";

const REDIRECT_URI = "https://vantex-kingtech49.vercel.app/api/deriv/callback";

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

type DerivAccount = {
  account_id?: string;
  loginid?: string;
  account_type?: string;
  currency?: string;
  status?: string;
};

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const clearCookies = (response: NextResponse) => {
    response.cookies.delete("vantex_deriv_verifier");
    response.cookies.delete("vantex_deriv_state");
    return response;
  };
  const error = url.searchParams.get("error");
  if (error) return clearCookies(NextResponse.redirect(new URL("/dashboard?deriv=cancelled", url.origin)));

  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const savedState = request.cookies.get("vantex_deriv_state")?.value;
  const verifier = request.cookies.get("vantex_deriv_verifier")?.value;
  if (!code || !returnedState || !savedState || !verifier || !safeEqual(returnedState, savedState)) {
    return clearCookies(NextResponse.redirect(new URL("/dashboard?deriv=verification_error", url.origin)));
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return clearCookies(NextResponse.redirect(new URL("/auth?next=/dashboard", url.origin)));

  const clientId = process.env.DERIV_CLIENT_ID || process.env.DERIV_APP_ID;
  if (!clientId) return clearCookies(NextResponse.redirect(new URL("/dashboard?deriv=configuration", url.origin)));

  try {
    const tokenResponse = await fetch("https://auth.deriv.com/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        code,
        code_verifier: verifier,
        redirect_uri: REDIRECT_URI,
      }),
      cache: "no-store",
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || typeof tokenData.access_token !== "string" || !Number.isFinite(tokenData.expires_in)) {
      return clearCookies(NextResponse.redirect(new URL("/dashboard?deriv=token_error", url.origin)));
    }

    const accountsResponse = await fetch("https://api.derivws.com/trading/v1/options/accounts", {
      headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: "application/json" },
      cache: "no-store",
    });
    const accountsPayload = await accountsResponse.json();
    if (!accountsResponse.ok) {
      return clearCookies(NextResponse.redirect(new URL("/dashboard?deriv=accounts_error", url.origin)));
    }

    const encrypted = encryptDerivToken(tokenData.access_token);
    const connectionStore = supabase.from("deriv_connections") as unknown as {
      upsert: (values: {
        user_id: string;
        access_token_ciphertext: string;
        access_token_iv: string;
        access_token_tag: string;
        expires_at: string;
        updated_at: string;
      }, options: { onConflict: string }) => Promise<{ error: { message: string } | null }>;
    };
    const { error: saveError } = await connectionStore.upsert({
      user_id: user.id,
      access_token_ciphertext: encrypted.ciphertext,
      access_token_iv: encrypted.iv,
      access_token_tag: encrypted.tag,
      expires_at: new Date(Date.now() + Number(tokenData.expires_in) * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (saveError) throw saveError;

    const rawAccounts = Array.isArray(accountsPayload.data)
      ? accountsPayload.data
      : accountsPayload.data && typeof accountsPayload.data === "object"
        ? [accountsPayload.data]
        : [];
    type AccountRow = {
      user_id: string;
      provider: string;
      provider_account_id: string;
      account_type: string;
      currency: string;
      status: string;
    };
    type QueryResponse = { error: { message: string } | null };
    type FilterQuery = {
      eq: (column: string, value: string) => FilterQuery;
      then: PromiseLike<QueryResponse>["then"];
    };
    type SelectQuery = {
      eq: (column: string, value: string) => SelectQuery;
      maybeSingle: () => Promise<{ data: { id: string } | null; error: { message: string } | null }>;
    };
    const accountTable = supabase.from("trading_accounts") as unknown as {
      select: (columns: string) => SelectQuery;
      update: (values: AccountRow) => FilterQuery;
      insert: (values: AccountRow) => Promise<QueryResponse>;
    };

    for (const raw of rawAccounts as DerivAccount[]) {
      const accountId = raw.account_id || raw.loginid;
      if (!accountId) continue;
      const row: AccountRow = {
        user_id: user.id,
        provider: "Deriv",
        provider_account_id: accountId,
        account_type: String(raw.account_type || "").toLowerCase().includes("demo") ? "demo" : "live",
        currency: raw.currency || "USD",
        status: ["pending", "active", "suspended", "closed"].includes(String(raw.status || "").toLowerCase()) ? String(raw.status).toLowerCase() : "active",
      };
      const { data: existing } = await accountTable.select("id")
        .eq("user_id", user.id).eq("provider", "Deriv")
        .eq("provider_account_id", accountId).maybeSingle();
      if (existing?.id) {
        const { error: updateError } = await accountTable.update(row)
          .eq("id", existing.id).eq("user_id", user.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await accountTable.insert(row);
        if (insertError) throw insertError;
      }
    }

    return clearCookies(NextResponse.redirect(new URL("/dashboard?deriv=connected", url.origin)));
  } catch {
    return clearCookies(NextResponse.redirect(new URL("/dashboard?deriv=connection_error", url.origin)));
  }
}
