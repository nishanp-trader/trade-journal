import { supabase } from "./supabase-client.ts";

const cacheKey = session => `tj_profile_v1_${session?.demo ? "demo" : (session?.userId || "local")}`;

export function initials(name, email) {
  const src = (name || email || "T").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (src[0] || "T").toUpperCase();
}

export function fallbackProfile(session) {
  if (session?.demo) return { display_name: "Demo Trader", email: "Demo journal", avatar_url: "", bio: "", trading_focus: "Gold", timezone: "Asia/Kathmandu" };
  const email = session?.email || "";
  const fromEmail = email ? email.split("@")[0].replace(/[._-]+/g, " ") : "Trader";
  return {
    display_name: session?.name || fromEmail,
    email,
    avatar_url: session?.avatarUrl || "",
    bio: "",
    trading_focus: "Gold",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kathmandu",
  };
}

export async function loadProfile(session) {
  const fallback = fallbackProfile(session);
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey(session)) || "null");
    if (cached) Object.assign(fallback, cached);
  } catch (_) {}
  if (!supabase || session?.demo || !session?.userId) return fallback;
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (user) {
      fallback.email = user.email || fallback.email;
      fallback.display_name = fallback.display_name || user.user_metadata?.full_name || user.user_metadata?.name || fallback.display_name;
      fallback.avatar_url = fallback.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture || "";
    }
    const { data, error } = await supabase.from("profiles").select("*").eq("id", session.userId).maybeSingle();
    if (error) throw error;
    if (data) {
      const profile = { ...fallback, ...data };
      localStorage.setItem(cacheKey(session), JSON.stringify(profile));
      return profile;
    }
    const profile = { ...fallback, id: session.userId };
    await supabase.from("profiles").upsert({ id: session.userId, email: profile.email, display_name: profile.display_name, avatar_url: profile.avatar_url, bio: profile.bio, trading_focus: profile.trading_focus, timezone: profile.timezone, updated_at: new Date().toISOString() });
    localStorage.setItem(cacheKey(session), JSON.stringify(profile));
    return profile;
  } catch (_) {
    return fallback;
  }
}

export async function saveProfile(session, fields) {
  const profile = { ...fallbackProfile(session), ...fields, email: session?.email || fields.email || "" };
  localStorage.setItem(cacheKey(session), JSON.stringify(profile));
  if (!supabase || session?.demo || !session?.userId) return profile;
  const payload = {
    id: session.userId,
    email: profile.email,
    display_name: profile.display_name?.trim() || null,
    avatar_url: profile.avatar_url?.trim() || null,
    bio: profile.bio?.trim() || null,
    trading_focus: profile.trading_focus || null,
    timezone: profile.timezone || null,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("profiles").upsert(payload);
  if (error) throw error;
  try { await supabase.auth.updateUser({ data: { full_name: payload.display_name, avatar_url: payload.avatar_url } }); } catch (_) {}
  return { ...profile, ...payload };
}
