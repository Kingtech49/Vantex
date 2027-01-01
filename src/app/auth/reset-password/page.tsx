"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setDone(true);
      setTimeout(() => router.replace("/auth"), 1600);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The password could not be updated.");
    } finally { setBusy(false); }
  }

  return <main className="auth-shell"><header className="auth-header"><Link className="brand" href="/"><span className="brand-mark">V</span><span>VANTEX</span></Link><Link className="auth-back" href="/auth">Back to sign in</Link></header><section className="auth-layout"><div className="auth-intro"><div className="eyebrow">ACCOUNT SECURITY</div><h1>Choose a new<br/><span>password.</span></h1><p>Set a new password for your VANTEX account.</p></div><div className="auth-card"><h2>New password</h2><p className="auth-subtitle">Use at least eight characters.</p><form onSubmit={submit}><label htmlFor="password">New password</label><div className="password-field"><input id="password" type={visible ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} minLength={8} required/><button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(v => !v)}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div><label htmlFor="confirm">Confirm password</label><input id="confirm" type={visible ? "text" : "password"} value={confirm} onChange={e => setConfirm(e.target.value)} minLength={8} required/>{error && <p className="auth-message error" role="alert">{error}</p>}{done && <p className="auth-message success" role="status">Password updated. Returning to sign in…</p>}<button className="auth-submit" disabled={busy || done}>{busy ? "Updating…" : "Update password"} <ArrowRight size={17}/></button></form></div></section></main>;
}
