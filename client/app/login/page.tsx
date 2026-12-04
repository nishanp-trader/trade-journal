"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Input from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel, FieldSet } from "@/components/ui/field";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  googleAuthReady, resetPassword, saveCompatSession, saveDemoSession,
  signInWithEmail, signInWithGoogle, signUpWithEmail, supabase, updatePassword,
} from "../../lib/supabase-client.ts";

function GoogleIcon() {
  return (
    <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.2 3.7-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.3 21.3 7.3 24 12 24z" />
      <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z" />
      <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z" />
    </svg>
  );
}

export default function Login() {
  const [mode, setMode] = useState("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [checking, setChecking] = useState(googleAuthReady);
  const [recovery, setRecovery] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const set = (k, v) => setForm(s => ({ ...s, [k]: v }));

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup" || params.get("signup") === "1") setMode("signup");
    if (!supabase) return;
    let alive = true;
    const finish = (event, session) => {
      if (!alive) return;
      if (event === "PASSWORD_RECOVERY") { setRecovery(true); setChecking(false); return; }
      if (session?.user) {
        saveCompatSession(session.user);
        window.location.replace("/dashboard");
      } else {
        setChecking(false);
      }
    };
    supabase.auth.getSession().then(({ data }) => finish("INITIAL", data.session)).catch(() => alive && setChecking(false));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => finish(event, session));
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const authError = params.get("error_description") || hash.get("error_description") || params.get("error") || hash.get("error");
    if (authError) setError(decodeURIComponent(authError.replace(/\+/g, " ")));
    if (hash.get("type") === "recovery") setRecovery(true);
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  const google = async () => {
    setError(""); setNotice(""); setBusy(true);
    try { await signInWithGoogle(); }
    catch (e) { setBusy(false); setError(e?.message || "Google sign-in could not start. Please try again."); }
  };

  const demo = () => { saveDemoSession(); window.location.replace("/dashboard"); };

  const submit = async e => {
    e.preventDefault();
    setError(""); setNotice("");
    const email = form.email.trim();
    if (!recovery && !/^\S+@\S+\.\S+$/.test(email)) { setError("Enter a valid email address."); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setBusy(true);
    try {
      if (recovery) {
        if (form.password !== form.confirm) throw new Error("Passwords do not match.");
        await updatePassword(form.password);
        setNotice("Password updated. Opening your journal…");
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) { saveCompatSession(data.session.user); window.location.replace("/dashboard"); }
        return;
      }
      if (mode === "signup") {
        if (!form.name.trim()) throw new Error("Enter your name.");
        if (form.password !== form.confirm) throw new Error("Passwords do not match.");
        const data = await signUpWithEmail({ name: form.name.trim(), email, password: form.password });
        if (data.session?.user) { saveCompatSession(data.session.user); window.location.replace("/dashboard"); return; }
        setNotice("Account created. Check your email and click the verification link, then sign in.");
        setMode("signin");
        return;
      }
      const data = await signInWithEmail({ email, password: form.password });
      if (data.user) { saveCompatSession(data.user); window.location.replace("/dashboard"); }
    } catch (err) {
      const msg = err?.message || "Something went wrong. Please try again.";
      setError(/email not confirmed/i.test(msg) ? "Please verify your email first. Check your inbox for the verification link." : msg);
    } finally { setBusy(false); }
  };

  const forgot = async () => {
    setError(""); setNotice("");
    const email = form.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError("Enter your email first, then tap Forgot password."); return; }
    setBusy(true);
    try { await resetPassword(email); setNotice("Password reset email sent. Check your inbox."); }
    catch (e) { setError(e?.message || "Could not send the reset email."); }
    finally { setBusy(false); }
  };

  return (
    <div className="relative grid min-h-screen place-items-center overflow-x-hidden bg-background p-5 text-foreground">
      <Card className="relative w-full max-w-[420px] shadow-xl">
        <CardHeader>
          <Link className="mb-2 flex items-center gap-2.5 text-[17px] font-extrabold text-foreground no-underline" href="/"><span className="grid size-9 place-items-center rounded-[10px] bg-primary text-primary-foreground"><ArrowUpRight aria-hidden="true" /></span>Trade Journal</Link>
          <CardTitle className="text-[27px] tracking-tight">{recovery ? "Set a new password" : mode === "signup" ? "Create your account" : "Welcome back"}</CardTitle>
          <CardDescription>{recovery ? "Choose a new password for your Trade Journal account." : mode === "signup" ? "Start free with email verification, or continue with Google." : "Sign in to your journal and pick up where you left off."}</CardDescription>
        </CardHeader>
        <CardContent>

        {!recovery && (
          <Tabs value={mode} onValueChange={value => { setMode(value); setError(""); setNotice(""); }} className="mb-3">
            <TabsList className="grid h-11 w-full grid-cols-2"><TabsTrigger value="signin">Sign in</TabsTrigger><TabsTrigger value="signup">Create account</TabsTrigger></TabsList>
          </Tabs>
        )}

        <form onSubmit={submit}>
          <FieldSet><FieldGroup>
          {mode === "signup" && !recovery && (
            <Field><FieldLabel htmlFor="login-name">Full name</FieldLabel><Input id="login-name" value={form.name} autoComplete="name" placeholder="Your name" onChange={e => set("name", e.target.value)} /></Field>
          )}
          {!recovery && (
            <Field><FieldLabel htmlFor="login-email">Email</FieldLabel><Input id="login-email" type="email" value={form.email} autoComplete="email" placeholder="you@example.com" onChange={e => set("email", e.target.value)} /></Field>
          )}
          <Field><FieldLabel htmlFor="login-password">{recovery ? "New password" : "Password"}</FieldLabel>
            <div className="relative"><Input id="login-password" type={showPw ? "text" : "password"} value={form.password} autoComplete={mode === "signup" || recovery ? "new-password" : "current-password"} placeholder="At least 6 characters" onChange={e => set("password", e.target.value)} /><button type="button" className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-transparent p-2 text-[13px] font-semibold text-muted-foreground hover:text-foreground" onClick={() => setShowPw(s => !s)}>{showPw ? "Hide" : "Show"}</button></div>
          </Field>
          {(mode === "signup" || recovery) && (
            <Field><FieldLabel htmlFor="login-confirm">Confirm password</FieldLabel><Input id="login-confirm" type={showPw ? "text" : "password"} value={form.confirm} autoComplete="new-password" placeholder="Repeat password" onChange={e => set("confirm", e.target.value)} /></Field>
          )}
          </FieldGroup>
          {error && <div className="mt-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-[13px] leading-relaxed text-destructive" role="alert">{error}</div>}
          {notice && <div className="mt-3 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-[13px] leading-relaxed text-foreground" role="status">{notice}</div>}
          <button className="mt-2.5 w-full cursor-pointer rounded-xl bg-primary p-3.5 text-[15px] font-bold text-primary-foreground shadow-lg transition hover:-translate-y-0.5 hover:bg-primary/90 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={busy || checking}>{busy ? "Please wait…" : recovery ? "Update password" : mode === "signup" ? "Create account" : "Sign in"}</button>
          </FieldSet>
        </form>
        {mode === "signin" && !recovery && <button type="button" className="mx-auto mt-3 block cursor-pointer bg-transparent font-semibold text-primary hover:underline disabled:opacity-50" onClick={forgot} disabled={busy}>Forgot password?</button>}

        {!recovery && <>
          <div className="my-[18px] flex items-center gap-3 text-xs text-[#7d8788] before:h-px before:flex-1 before:bg-white/[.08] after:h-px after:flex-1 after:bg-white/[.08]">or</div>
          <button className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-white/20 bg-white px-4 py-3 text-[15px] font-bold text-[#1f1f1f] shadow-lg shadow-black/30 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60" onClick={google} disabled={!googleAuthReady || busy || checking}>
            <GoogleIcon />
            <span>{checking ? "Checking your session…" : busy ? "Opening Google…" : "Continue with Google"}</span>
          </button>
          <button className="mt-2.5 w-full cursor-pointer rounded-xl border border-border bg-background p-[13px] text-[15px] font-semibold text-foreground transition hover:bg-accent" onClick={demo}>Explore the demo journal</button>
        </>}
        <Link className="mt-3.5 block text-center text-[13px] text-muted-foreground hover:text-foreground" href="/">Back to homepage</Link>
        <p className="mt-[18px] rounded-xl border border-border bg-muted px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">Email accounts need verification before the first sign-in. Demo visitors see sample data; signed-in users get their own cloud-synced journal.</p>
        </CardContent>
      </Card>
    </div>
  );
}
