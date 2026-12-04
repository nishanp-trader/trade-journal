"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { saveCompatSession, signUpWithEmail } from "../../lib/supabase-client.ts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet } from "../../components/ui/field";
import Input from "../../components/ui/input";
import SiteNavbar from "../../components/layout/site-navbar";
import SiteFooter from "../../components/layout/site-footer";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setNotice("");
    if (password.length < 6) { setError("Use a password with at least 6 characters."); return; }
    if (password !== confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      const { user, session } = await signUpWithEmail({ name: name.trim(), email: email.trim(), password });
      if (session?.user) { saveCompatSession(session.user); window.location.assign("/dashboard"); return; }
      if (user) setNotice("Your account is ready. Check your email and follow the verification link before signing in.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn't create your account. Please try again.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-background text-foreground">
    <SiteNavbar />
    <section className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center px-5 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Start your journal</p>
          <CardTitle className="mt-2 text-3xl">Create an account</CardTitle>
          <CardDescription>Create a private space to record and review your trades.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit}>
            <FieldSet>
              <FieldGroup>
                <Field><FieldLabel htmlFor="signup-name">Full name</FieldLabel><Input id="signup-name" autoComplete="name" required value={name} onChange={event => setName(event.target.value)} placeholder="Your name" /></Field>
                <Field><FieldLabel htmlFor="signup-email">Email address</FieldLabel><Input id="signup-email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" /></Field>
                <Field><FieldLabel htmlFor="signup-password">Password</FieldLabel><Input id="signup-password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 6 characters" /><FieldDescription>Use at least six characters.</FieldDescription></Field>
                <Field><FieldLabel htmlFor="signup-confirm">Confirm password</FieldLabel><Input id="signup-confirm" type="password" autoComplete="new-password" minLength={6} required value={confirm} onChange={event => setConfirm(event.target.value)} placeholder="Enter your password again" /></Field>
              </FieldGroup>
              {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
              {notice && <p role="status" className="rounded-md border border-primary/30 bg-primary/10 p-3 text-sm text-foreground">{notice}</p>}
              <button className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-wait disabled:opacity-60" disabled={busy} type="submit">{busy ? "Creating account…" : "Create account"}<ArrowUpRight data-icon="inline-end" /></button>
            </FieldSet>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">Already have an account? <Link className="font-medium text-primary underline-offset-4 hover:underline" href="/login">Sign in</Link></p>
        </CardContent>
      </Card>
    </section>
    <SiteFooter />
  </main>;
}
