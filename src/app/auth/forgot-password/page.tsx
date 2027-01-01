"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: (process.env.NEXT_PUBLIC_SITE_URL || "https://vantex-kingtech49.vercel.app") + "/auth/callback?next=/auth/reset-password"
      });
      if (resetError) throw resetError;
      setMessage("If an account exists for that email, a password reset link will be sent.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We could not process that request.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-shell"><header className="auth-header"><Link className="brand" href="/"><span className="brand-mark">V</span><span>VANTEX</span></Link><Link className="auth-back" href="/auth"><ArrowLeft size={15}/> Back to sign in</Link></header><section className="auth-layout"><div className="auth-intro"><div className="eyebrow">ACCOUNT RECOVERY</div><h1>Get back to<br/><span>your account.</span></h1><p>Enter the email address linked to your VANTEX account. We will send a secure password reset link if the account exists.</p></div><div className="auth-card"><div className="auth-card-heading"><div><h2>Reset password</h2><p>We&apos;ll email you a secure reset link.</p></div></div><form onSubmit={submit}><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} required/>{error && <p className="auth-message error" role="alert">{error}</p>}{message && <p className="auth-message success" role="status">{message}</p>}<button className="auth-submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"} <ArrowRight size={17}/></button></form><p className="auth-terms">For your security, the response does not reveal whether an email is registered.</p></div></section><footer className="auth-footer"><span>© {new Date().getFullYear()} VANTEX</span><span>Secure account access</span></footer></main>;
}
