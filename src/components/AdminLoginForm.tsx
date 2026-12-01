"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!supabaseConfigured || !supabase) {
      setMessage("Supabase is not configured. Check the local environment file and restart the app.");
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setBusy(false);
      setMessage("Sign-in failed. Check your email and password.");
      return;
    }

    const { data: userResult, error: userError } = await supabase.auth.getUser();
    const { data: profile, error: profileError } = userResult.user
      ? await supabase.from("profiles").select("role").eq("id", userResult.user.id).maybeSingle()
      : { data: null, error: userError };

    if (userError || profileError || profile?.role !== "admin") {
      await supabase.auth.signOut();
      setBusy(false);
      setMessage("This account does not have admin access.");
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  return <main className="admin-wrap admin-login-wrap container">
    <a className="brand" href="/" aria-label="Shri Karni Car Wash home"><span className="brand-monogram">SK</span><span className="brand-name">SHRI KARNI<small>CAR WASH · JAIPUR</small></span></a>
    <section className="admin-login-card">
      <div className="eyebrow"><span className="eyebrow-line" /> PRIVATE ADMIN ACCESS</div>
      <h1>Welcome back.</h1>
      <p className="muted">Sign in with the administrator account for Shri Karni Car Wash.</p>
      <form onSubmit={submit} className="admin-login-form">
        <label className="field">Email address<input required type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} /></label>
        <label className="field">Password<input required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /></label>
        {message && <p className="admin-alert" role="alert">{message}</p>}
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in to dashboard"}</button>
      </form>
      <a className="admin-back-link" href="/">← Back to website</a>
    </section>
  </main>;
}
