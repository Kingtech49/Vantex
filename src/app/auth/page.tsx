"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "signin") {
        const { data: signInData, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (authError) {
          if (authError.message.toLowerCase().includes("invalid login credentials")) {
            throw new Error("The email or password does not match an existing VANTEX login. Your saved profile has not been deleted. Use “Forgot password?” to securely reset your password.");
          }
          if (authError.message.toLowerCase().includes("email not confirmed")) {
            throw new Error("Please confirm your email address before signing in. Check your inbox for the VANTEX confirmation email.");
          }
          throw authError;
        }
        // Keep the permanent profile row attached to the authenticated Supabase user ID.
        // Ignore conflicts so existing identity/profile details are never overwritten.
        if (signInData.user) {
          const { error: profileError } = await supabase.from("profiles").upsert(
            { id: signInData.user.id },
            { onConflict: "id", ignoreDuplicates: true }
          );
          if (profileError) console.error("VANTEX profile check failed:", profileError.message);
        }
        const requestedNext = new URLSearchParams(window.location.search).get("next");
        const safeNext = requestedNext?.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";
        router.replace(safeNext);
        router.refresh();
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { emailRedirectTo: window.location.origin + "/auth/callback" }
        });
        if (authError) throw authError;
        if (data.session) {
          router.replace("/dashboard");
          router.refresh();
        } else {
          setMessage("Account request received. Check your email to confirm your address before signing in.");
        }
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We could not complete your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <header className="auth-header">
        <Link className="brand" href="/"><span className="brand-mark">V</span><span>VANTEX</span></Link>
        <Link className="auth-back" href="/"><ArrowLeft size={15} /> Back to home</Link>
      </header>
      <section className="auth-layout">
        <div className="auth-intro">
          <div className="eyebrow"><span className="live-dot" /> YOUR TRADING SPACE</div>
          <h1>Access your<br /><span>market workspace.</span></h1>
          <p>Sign in to your VANTEX account or create an account to get started.</p>
          <div className="auth-promise"><ShieldCheck size={19} /><span>Protected account access<br /><small>Secure authentication powered by Supabase.</small></span></div>
        </div>
        <div className="auth-card">
          <div className="auth-card-heading"><span className="auth-lock"><LockKeyhole size={18} /></span><div><h2>{mode === "signin" ? "Welcome back" : "Create your account"}</h2><p>{mode === "signin" ? "Enter your details to continue." : "Use your email to register."}</p></div></div>
          <div className="auth-tabs"><button type="button" className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>Sign in</button><button type="button" className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>Create account</button></div>
          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} required />
            <label htmlFor="password">Password</label>
            <div className="password-field"><input id="password" type={showPassword ? "text" : "password"} autoComplete={mode === "signin" ? "current-password" : "new-password"} placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} minLength={8} required /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            {mode === "signin" && <Link className="forgot-link" href="/auth/forgot-password">Forgot password?</Link>}
            {error && <p className="auth-message error" role="alert">{error}</p>}
            {message && <p className="auth-message success" role="status">{message}</p>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in securely" : "Create account"} <ArrowRight size={17} /></button>
          </form>
          <p className="auth-terms">By continuing, you agree to use VANTEX in accordance with its account and platform terms.</p>
        </div>
      </section>
      <footer className="auth-footer"><span>© {new Date().getFullYear()} VANTEX</span><span>Secure account access</span></footer>
    </main>
  );
}
