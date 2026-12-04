import { createClient } from "@supabase/supabase-js";

// Filled in after the Supabase project is created. The anon key is the
// public frontend key; row-level security protects the data.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const supabase = SUPABASE_URL && SUPABASE_ANON_KEY
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export const googleAuthReady = !!supabase;

export function saveCompatSession(user) {
  try {
    localStorage.setItem("tj_session", JSON.stringify({
      email: user?.email || "",
      at: Date.now(),
      demo: false,
      provider: user?.app_metadata?.provider || user?.identities?.[0]?.provider || "email",
      userId: user?.id || "",
      name: user?.user_metadata?.full_name || user?.user_metadata?.name || "",
      avatarUrl: user?.user_metadata?.avatar_url || user?.user_metadata?.picture || "",
    }));
  } catch (_) {}
}

export function saveDemoSession() {
  try { localStorage.setItem("tj_session", JSON.stringify({ email: "demo@tradejournal.local", at: Date.now(), demo: true })); } catch (_) {}
}

export function getLocalSession() {
  try {
    const s = JSON.parse(localStorage.getItem("tj_session") || "null");
    if (!s) return null;
    if (s.demo) return s;
    if ((s.provider === "google" || s.provider === "email") && s.userId) return s;
    return null;
  } catch (_) { return null; }
}

export function hasLocalSession() { return !!getLocalSession(); }

export async function signInWithGoogle() {
  if (!supabase) throw new Error("Google sign-in is not connected yet.");
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/login`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error) throw error;
}

export async function signUpWithEmail({ name, email, password }) {
  if (!supabase) throw new Error("Account creation is not connected yet.");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/login`,
      data: { full_name: name },
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithEmail({ email, password }) {
  if (!supabase) throw new Error("Email sign-in is not connected yet.");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function resetPassword(email) {
  if (!supabase) throw new Error("Password reset is not connected yet.");
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login` });
  if (error) throw error;
}

export async function updatePassword(password) {
  if (!supabase) throw new Error("Password update is not connected yet.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function signOutEverywhere() {
  try { if (supabase) await supabase.auth.signOut(); } catch (_) {}
  try { localStorage.removeItem("tj_session"); } catch (_) {}
}
