// Persistence + Supabase sync, ported from trade-journal-vercel/app.html.
// localStorage keys are unchanged so existing user data loads as-is.
import { calc, demo, badDemo, isOldDemo, withCalc } from "./logic.ts";
import { supabase } from "./supabase-client.ts";

export const LS = "tj_data_v3", LS_OLD2 = "tj_data_v2", LS_OLD = "tj_data_v1", LSN = "tj_name_v1";
export const DEMO_LS = "tj_demo_data_v1";
export const SETKEY = "tj_settings_v1", SBK = "tj_supabase_v1";
export const DEFSET = { balance: null, be: 0, hide: false, theme: "dark", sections: { edge: true, kpis: true, calendar: true, performance: true, recent: true } };

const safeId = v => String(v || "local").replace(/[^a-zA-Z0-9_-]/g, "_");

export function dataKeyForSession(session) {
  if (session?.demo) return DEMO_LS;
  return `${LS}_user_${safeId(session?.userId || session?.email || "local")}`;
}

export function settingsKeyForSession(session) {
  if (session?.demo) return `${SETKEY}_demo`;
  return `${SETKEY}_user_${safeId(session?.userId || session?.email || "local")}`;
}

export function isDemoData(d) {
  if (!d || !Array.isArray(d.trades) || !Array.isArray(d.accounts)) return false;
  const demoNames = ["5K Funded", "50K Challenge", "100K Verification"];
  const hasDemoAccounts = demoNames.every(name => d.accounts.some(a => a.name === name && a.start === "2026-09-11"));
  return hasDemoAccounts && d.trades.length >= 80;
}

function parseDb(raw) {
  try {
    const d = JSON.parse(raw || "null");
    return d && Array.isArray(d.trades) && Array.isArray(d.accounts) ? d : null;
  } catch (_) { return null; }
}

const emptyDb = () => ({ trades: [], accounts: [] });

export function loadSettings(session) {
  try {
    const key = settingsKeyForSession(session);
    let s = JSON.parse(localStorage.getItem(key) || "null");
    if (!s && !session?.demo) {
      s = JSON.parse(localStorage.getItem(SETKEY) || "null");
      if (s) localStorage.setItem(key, JSON.stringify(s));
    }
    if (!s) return JSON.parse(JSON.stringify(DEFSET));
    return { balance: s.balance > 0 ? s.balance : null, be: Math.max(0, +s.be || 0), hide: !!s.hide, theme: s.theme === "light" ? "light" : "dark", sections: { ...DEFSET.sections, ...(s.sections || {}) } };
  } catch (_) { return JSON.parse(JSON.stringify(DEFSET)); }
}

export function saveSettings(set, session) {
  localStorage.setItem(settingsKeyForSession(session), JSON.stringify(set));
  // Persist settings (starting balance etc.) on the signed-in account so
  // logging in again — even on another browser/device — never asks again.
  if (supabase && session && !session.demo && session.userId) {
    supabase.auth.updateUser({ data: { tj_settings: set } }).catch(() => {});
  }
}

export async function loadCloudSettings(session) {
  if (!supabase || !session || session.demo || !session.userId) return null;
  try {
    const { data } = await supabase.auth.getUser();
    const s = data?.user?.user_metadata?.tj_settings;
    if (!s) return null;
    const clean = { balance: s.balance > 0 ? s.balance : null, be: Math.max(0, +s.be || 0), hide: !!s.hide, theme: s.theme === "light" ? "light" : "dark", sections: { ...DEFSET.sections, ...(s.sections || {}) } };
    localStorage.setItem(settingsKeyForSession(session), JSON.stringify(clean));
    return clean;
  } catch (_) { return null; }
}

export function sbCfg() {
  try { const c = JSON.parse(localStorage.getItem(SBK) || "null"); return c && c.url && c.key ? c : null; } catch (_) { return null; }
}

export function saveLocalTo(key, db) { localStorage.setItem(key, JSON.stringify(db)); }
export function saveLocal(db) { saveLocalTo(LS, db); }

// Demo visitors get the sample journal in its own storage key. Signed-in
// users get a per-user journal and never inherit the demo dataset.
export function loadData(session) {
  const storageKey = dataKeyForSession(session);
  const demoMode = !!session?.demo;
  let db = parseDb(localStorage.getItem(storageKey));

  if (demoMode) {
    if (!db || badDemo(db) || isOldDemo(db)) { db = demo(); saveLocalTo(storageKey, db); }
    return { db: withCalc(db), freshLocal: false, storageKey };
  }

  if (db) {
    if (badDemo(db) || isOldDemo(db) || isDemoData(db)) { db = emptyDb(); saveLocalTo(storageKey, db); }
    return { db: withCalc(db), freshLocal: false, storageKey };
  }

  // Migrate only genuine pre-auth local data into the signed-in user's key.
  for (const k of [LS, LS_OLD2, LS_OLD]) {
    const legacy = parseDb(localStorage.getItem(k));
    if (legacy && !badDemo(legacy) && !isOldDemo(legacy) && !isDemoData(legacy)) {
      saveLocalTo(storageKey, legacy);
      return { db: withCalc(legacy), freshLocal: false, storageKey };
    }
  }

  db = emptyDb();
  saveLocalTo(storageKey, db);
  return { db: withCalc(db), freshLocal: true, storageKey };
}

export const SB_SQL = `create table if not exists public.trades (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.prop_accounts (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.trades enable row level security;
alter table public.prop_accounts enable row level security;
drop policy if exists "personal full access" on public.trades;
create policy "personal full access" on public.trades
  for all using (true) with check (true);
drop policy if exists "personal full access" on public.prop_accounts;
create policy "personal full access" on public.prop_accounts
  for all using (true) with check (true);`;

const cleanRec = o => { const c = { ...o }; delete c.pnl; delete c.r; delete c.rr; delete c.risk; return c; };

// Supabase sync engine with the same diff/upload/init behavior as the vanilla
// syncDiff / uploadAll / initCloud. Callbacks let React own db + sync status.
export class CloudSync {
  getDb: () => any;
  setDb: (db: any) => void;
  setSync: (status: string) => void;
  storageKey: string;
  demoMode: boolean;
  session: any;
  SB: any;
  snap: any;
  timer: ReturnType<typeof setTimeout> | null;
  userId: string | null;
  constructor({ getDb, setDb, setSync, storageKey = LS, demoMode = false, session = null }) {
    this.getDb = getDb; this.setDb = setDb; this.setSync = setSync;
    this.storageKey = storageKey; this.demoMode = demoMode; this.session = session;
    this.SB = null; this.snap = null; this.timer = null; this.userId = session?.userId || null;
  }
  makeSnap(db) {
    const m = { trades: {}, accounts: {} };
    db.trades.forEach(t => m.trades[String(t.id)] = JSON.stringify(cleanRec(t)));
    db.accounts.forEach(a => m.accounts[String(a.id)] = JSON.stringify(cleanRec(a)));
    return m;
  }
  queueSync() { if (!this.SB) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.syncDiff(), 400); }
  save(db) { saveLocalTo(this.storageKey, db); if (!this.demoMode) this.queueSync(); }
  async syncDiff() {
    if (!this.SB || !this.snap) return;
    try {
      const cur = this.makeSnap(this.getDb()); const now = new Date().toISOString();
      for (const [tbl, key] of [["trades", "trades"], ["prop_accounts", "accounts"]]) {
        const ups = Object.keys(cur[key]).filter(id => this.snap[key][id] !== cur[key][id]).map(id => ({ user_id: this.userId, id, data: JSON.parse(cur[key][id]), updated_at: now }));
        const dels = Object.keys(this.snap[key]).filter(id => !(id in cur[key]));
        if (ups.length) { const { error } = await this.SB.from(tbl).upsert(ups); if (error) throw error; }
        if (dels.length) { const { error } = await this.SB.from(tbl).delete().eq("user_id", this.userId).in("id", dels); if (error) throw error; }
      }
      this.snap = cur; this.setSync("Synced");
    } catch (_) { this.setSync("Offline"); }
  }
  async uploadAll() {
    const db = this.getDb(); const now = new Date().toISOString();
    const tr = db.trades.map(t => ({ user_id: this.userId, id: String(t.id), data: cleanRec(t), updated_at: now }));
    const ac = db.accounts.map(a => ({ user_id: this.userId, id: String(a.id), data: cleanRec(a), updated_at: now }));
    if (tr.length) { const { error } = await this.SB.from("trades").upsert(tr); if (error) throw error; }
    if (ac.length) { const { error } = await this.SB.from("prop_accounts").upsert(ac); if (error) throw error; }
    this.snap = this.makeSnap(db); this.setSync("Synced");
  }
  async initCloud(freshLocal) {
    if (this.demoMode) {
      this.SB = null;
      this.setSync("Demo data");
      return;
    }
    if (!supabase) {
      this.SB = null;
      this.setSync("Local only");
      return;
    }
    try {
      this.SB = supabase;
      const { data: userData, error: userError } = await this.SB.auth.getUser();
      if (userError) throw userError;
      this.userId = userData?.user?.id || this.session?.userId || null;
      if (!this.userId) { this.SB = null; this.setSync("Local only"); return; }
      const [tr, ac] = await Promise.all([
        this.SB.from("trades").select("id,data").eq("user_id", this.userId),
        this.SB.from("prop_accounts").select("id,data").eq("user_id", this.userId),
      ]);
      if (tr.error) throw tr.error; if (ac.error) throw ac.error;
      if (tr.data.length || ac.data.length) {
        let db = { trades: tr.data.map(r => r.data), accounts: ac.data.map(r => r.data) };
        if (badDemo(db) || isOldDemo(db) || isDemoData(db)) {
          const empty = withCalc(emptyDb());
          saveLocalTo(this.storageKey, empty);
          this.snap = this.makeSnap(db);
          this.setSync("Local only");
          this.setDb(empty);
          return;
        }
        db = withCalc(db); saveLocalTo(this.storageKey, db); this.snap = this.makeSnap(db); this.setSync("Synced"); this.setDb(db);
      } else {
        await this.uploadAll();
      }
    } catch (_) { this.setSync("Offline"); }
  }
  disconnect() { localStorage.removeItem(SBK); this.SB = null; this.snap = null; this.setSync("Local only"); }
}

export function recalc(db) { db.trades.forEach(t => Object.assign(t, calc(t))); return db; }
