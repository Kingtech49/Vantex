import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, UserRound } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/auth?error=configuration");
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/dashboard");

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">V</span><span>VANTEX</span></Link>
        <div className="dashboard-user"><UserRound size={16}/><span>{user.email}</span></div>
      </header>
      <section className="dashboard-welcome">
        <div className="eyebrow">ACCOUNT WORKSPACE</div>
        <h1>Welcome to <span>VANTEX.</span></h1>
        <p>Your account is authenticated. We are preparing the live trading workspace and provider connections.</p>
      </section>
      <section className="dashboard-status">
        <div className="dashboard-status-icon"><ShieldCheck size={23}/></div>
        <div><h2>Account access confirmed</h2><p>You are signed in securely. Trading, funding and market services will appear here once their live integrations and account checks are completed.</p></div>
      </section>
      <div className="dashboard-grid">
        <article><span>ACCOUNT EMAIL</span><strong>{user.email}</strong><small>Verified by your sign-in session</small></article>
        <article><span>TRADING SERVICES</span><strong>Integration pending</strong><small>No simulated balances or trades are displayed.</small></article>
        <article><span>ACCOUNT SECURITY</span><strong>Authentication active</strong><small>Session managed securely.</small></article>
      </div>
      <footer className="dashboard-footer"><Link href="/"><ArrowLeft size={14}/> Return to VANTEX home</Link><span>VANTEX account workspace</span></footer>
    </main>
  );
}
