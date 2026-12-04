"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Dashboard from "@/components/dashboard/dashboard.jsx";
import { getLocalSession, hasLocalSession, saveCompatSession, saveDemoSession, supabase } from "@/lib/supabase-client.ts";

export default function DashboardPage() {
  const [session, setSession] = useState(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") saveDemoSession();
    if (hasLocalSession()) { setSession(getLocalSession()); setChecked(true); return; }
    if (!supabase) { setChecked(true); return; }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) { saveCompatSession(data.session.user); setSession(getLocalSession()); }
      setChecked(true);
    }).catch(() => setChecked(true));
  }, []);
  if (!checked) return <main className="grid min-h-screen place-items-center bg-background text-muted-foreground">Opening your journal…</main>;
  if (!session) return <main className="grid min-h-screen place-items-center bg-background text-foreground"><Link href="/login" className="rounded-lg bg-primary px-4 py-2 text-primary-foreground">Sign in to your journal</Link></main>;
  return <Dashboard session={session} navigate={(to) => { window.location.href = to === "login" ? "/login" : "/"; }} />;
}
