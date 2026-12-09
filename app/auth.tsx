"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";

export function AuthPage({ mode }: { mode: "login" | "signup" | "forgot" }) {
  const [sent, setSent] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const router = useRouter();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (mode === "forgot" && params.get("update") === "1") setRecoveryMode(true);
    if (params.has("authError")) setError("We couldn’t verify that link. Please request a new email and try again.");
  }, [mode]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setNotice(""); setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.push("/dashboard"); router.refresh();
      } else if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({ email, password, options: { data: { full_name: String(form.get("name") ?? "").trim() }, emailRedirectTo: authCallbackUrl("/dashboard") } });
        if (authError) throw authError;
        if (data.session) { router.push("/dashboard"); router.refresh(); }
        else setNotice("Account created. Check your email to confirm your address, then sign in.");
      } else {
        if (recoveryMode) {
          const { error: authError } = await supabase.auth.updateUser({ password });
          if (authError) throw authError;
          router.push("/dashboard"); router.refresh();
        } else {
          const { error: authError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authCallbackUrl("/forgot-password?update=1") });
          if (authError) throw authError;
          setSent(true);
        }
      }
    } catch (authError) { setError(authError instanceof Error ? authError.message : "Authentication request failed."); }
    finally { setSubmitting(false); }
  }
  const title = mode === "login" ? "Welcome back" : mode === "signup" ? "Create your account" : recoveryMode ? "Choose a new password" : "Reset your password";
  return <main className="auth-page"><section className="auth-brand-side"><Link href="/" className="brand"><span className="brand-mark"><span>↗</span></span><span>apply<span className="brand-light">flow</span></span></Link><div className="auth-quote"><div className="quote-mark">“</div><h1>A little progress, every day.</h1><p>Keep your job search organized, your next steps clear, and your momentum going.</p><div className="quote-user"><div className="profile-pic">AF</div><span><strong>ApplyFlow</strong><small>Your next chapter starts here</small></span></div><div className="quote-dots"><i/><i/><i/></div></div><span className="auth-copyright">© 2026 ApplyFlow, Inc.</span></section><section className="auth-form-side"><div className="auth-form-wrap"><Link className="auth-mobile-brand brand" href="/"><span className="brand-mark"><span>↗</span></span><span>apply<span className="brand-light">flow</span></span></Link><div className="auth-heading"><h2>{sent ? "Check your inbox" : title}</h2><p>{sent ? "If an account exists for that email, you’ll receive a reset link shortly." : recoveryMode ? "Enter a new password for your account." : mode === "login" ? "Enter your details to sign in to your account." : mode === "signup" ? "Start organizing your job search today." : "Enter your email and we’ll send you a reset link."}</p></div>{!sent&&<form className="auth-form" onSubmit={submit}>{mode === "signup"&&<label>Full name<input name="name" required placeholder="Jordan Davis" autoComplete="name"/></label>}{mode !== "forgot"&&<label>Email address<input name="email" required type="email" placeholder="you@example.com" autoComplete="email"/></label>}{(mode !== "forgot" || recoveryMode)&&<label><span className="password-label">{recoveryMode?"New password":"Password"}{mode === "login"&&<Link href="/forgot-password">Forgot password?</Link>}</span><input name="password" required type="password" placeholder="At least 8 characters" autoComplete={mode === "login"?"current-password":"new-password"} minLength={8}/></label>}{mode === "forgot"&&!recoveryMode&&<label>Email address<input name="email" required type="email" placeholder="you@example.com" autoComplete="email"/></label>}<button className="primary-button auth-submit" disabled={submitting}>{submitting?"Please wait…":recoveryMode?"Update password":mode === "forgot"?"Send reset link":mode === "signup"?"Create account":"Sign in"}</button>{notice&&<div className="auth-notice">{notice}</div>}{error&&<div role="alert" className="auth-error">{error}</div>}</form>}<div className="auth-switch">{mode === "login"?<>Don’t have an account? <Link href="/signup">Sign up</Link></>:mode === "signup"?<>Already have an account? <Link href="/login">Sign in</Link></>:<>Remember your password? <Link href="/login">Back to sign in</Link></>}</div><div className="auth-provider-note"><span>ⓘ</span> Sign-in uses your Supabase project session. Application access is protected by Row Level Security.</div></div></section></main>;
}

function authCallbackUrl(next: string) {
  const callback = new URL("/auth/callback", window.location.origin);
  callback.searchParams.set("next", next);
  return callback.toString();
}
