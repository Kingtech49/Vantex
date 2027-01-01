import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Bell, CircleCheck, Clock3, ShieldCheck, UserRound, CandlestickChart } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function readableStatus(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function DashboardPage() {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/auth?error=configuration");
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/dashboard");

  const [profileResult, kycResult, fundingResult, accountsResult, tradesResult, unreadResult] =
    await Promise.all([
      supabase.from("profiles").select("display_name,country_code,timezone").eq("id", user.id).maybeSingle(),
      supabase.from("kyc_submissions").select("status,submitted_at").eq("user_id", user.id).order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("funding_requests").select("id,direction,amount,currency,status,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5),
      supabase.from("trading_accounts").select("id,provider,account_type,currency,status").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("trades").select("id,symbol,status,profit_loss,currency,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5),
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
    ]);

  const profile = profileResult.data as { display_name: string | null; country_code: string | null; timezone: string | null } | null;
  const kyc = kycResult.data as { status: string; submitted_at: string } | null;
  const funding = (fundingResult.data ?? []) as { id: string; direction: string; amount: number; currency: string; status: string; created_at: string }[];
  const accounts = (accountsResult.data ?? []) as { id: string; provider: string; account_type: string; currency: string; status: string }[];
  const trades = (tradesResult.data ?? []) as { id: string; symbol: string; status: string; profit_loss: number | null; currency: string | null; created_at: string }[];
  const unreadCount = unreadResult.count ?? 0;
  const displayName = profile?.display_name?.trim() || user.email?.split("@")[0] || "Trader";

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">V</span><span>VANTEX</span></Link>
        <div className="dashboard-user"><Link href="/markets"><CandlestickChart size={15}/> Markets</Link><Bell size={15}/><span>{unreadCount} unread</span><UserRound size={16}/><span>{user.email}</span></div>
      </header>

      <section className="dashboard-welcome">
        <div className="eyebrow">ACCOUNT WORKSPACE</div>
        <h1>Welcome, <span>{displayName}.</span></h1>
        <p>Your personal VANTEX account overview. Information below is read from your secured account records.</p>
        <div style={{ marginTop: 22 }}><Link className="primary-button" href="/markets"><CandlestickChart size={17}/> Open Markets</Link></div>
      </section>

      <section className="dashboard-status">
        <div className="dashboard-status-icon"><ShieldCheck size={23}/></div>
        <div><h2>Account access confirmed</h2><p>Your sign-in session is active. Live market data and trade execution will be enabled only after the provider connection is configured and verified.</p></div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading"><div><div className="eyebrow">ACCOUNT DETAILS</div><h2>Your profile</h2></div><span className="dashboard-record-count">SECURE PROFILE</span></div>
        <div className="dashboard-grid">
          <article><span>ACCOUNT EMAIL</span><strong>{user.email}</strong><small>Authentication account</small></article>
          <article><span>COUNTRY</span><strong>{profile?.country_code ?? "Not provided"}</strong><small>Saved account country</small></article>
          <article><span>IDENTITY VERIFICATION</span><strong>{kyc ? readableStatus(kyc.status) : "Not submitted"}</strong><small>{kyc ? "Latest KYC submission status" : "No identity document submitted"}</small></article>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading"><div><div className="eyebrow">TRADING ACCESS</div><h2>Trading accounts</h2></div><div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}><span className="dashboard-record-count">{accounts.length} LINKED</span><Link className="primary-button" href="/api/deriv/connect">{accounts.some((account) => account.provider === "Deriv") ? "Reconnect Deriv" : "Connect Deriv"}</Link></div></div>
        {accounts.length ? <div className="dashboard-record-list">{accounts.map((account) => <article className="dashboard-record" key={account.id}><div><strong>{account.provider}</strong><small>{readableStatus(account.account_type)} account · {account.currency}</small></div><span className={account.status === "active" ? "record-status active" : "record-status"}>{readableStatus(account.status)}</span></article>)}</div> : <div className="dashboard-empty"><Clock3 size={18}/><div><strong>No trading account connected</strong><p>Your provider account will appear here after a verified connection is established.</p></div></div>}
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading"><div><div className="eyebrow">ACCOUNT ACTIVITY</div><h2>Recent funding requests</h2></div><span className="dashboard-record-count">{funding.length} RECENT</span></div>
        {funding.length ? <div className="dashboard-record-list">{funding.map((request) => <article className="dashboard-record" key={request.id}><div><strong>{readableStatus(request.direction)} · {Number(request.amount).toLocaleString(undefined, { maximumFractionDigits: 8 })} {request.currency}</strong><small>{new Date(request.created_at).toLocaleString()}</small></div><span className={request.status === "approved" ? "record-status active" : "record-status"}>{readableStatus(request.status)}</span></article>)}</div> : <div className="dashboard-empty"><CircleCheck size={18}/><div><strong>No funding requests yet</strong><p>There are no deposit or withdrawal requests on this account.</p></div></div>}
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading"><div><div className="eyebrow">TRADE RECORDS</div><h2>Recent trades</h2></div><span className="dashboard-record-count">{trades.length} RECENT</span></div>
        {trades.length ? <div className="dashboard-record-list">{trades.map((trade) => <article className="dashboard-record" key={trade.id}><div><strong>{trade.symbol}</strong><small>{new Date(trade.created_at).toLocaleString()} · {trade.profit_loss === null ? "P/L pending" : `${trade.profit_loss} ${trade.currency ?? ""}`}</small></div><span className="record-status">{readableStatus(trade.status)}</span></article>)}</div> : <div className="dashboard-empty"><Clock3 size={18}/><div><strong>No trade records</strong><p>Real trade history will appear after a provider trade has been confirmed.</p></div></div>}
      </section>

      <footer className="dashboard-footer"><Link href="/"><ArrowLeft size={14}/> Return to VANTEX home</Link><span>VANTEX account workspace</span></footer>
    </main>
  );
}
