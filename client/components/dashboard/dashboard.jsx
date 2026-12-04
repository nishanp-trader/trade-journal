import { ArrowUpRight, BarChart3, BookOpen, Image, Landmark, Menu, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs.tsx";
import Input from "../ui/input.tsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NAV, stats, accStats, calc, demo, downloadBlob } from "../../lib/logic.ts";
import { loadData, loadSettings, loadCloudSettings, saveSettings, saveLocal, CloudSync, SBK } from "../../lib/storage.ts";
import { signOutEverywhere } from "../../lib/supabase-client.ts";
import { fallbackProfile, initials, loadProfile, saveProfile } from "../../lib/profile.ts";
import Journal from "./journal.jsx";
import Trades from "./trades.jsx";
import Review from "./review.jsx";
import Analytics from "./analytics.jsx";
import Prop from "./prop.jsx";
import Risk from "./risk.jsx";
import {
  TradeDrawer, AccountDrawer, ConfirmModal, BalanceModal, CustomizeModal, ProfileModal,
  LogTradeModal, AccountFormModal, ShareModal, DbPanelModal, DeleteAllTradesModal, Lightbox,
} from "./overlays.jsx";

const NAVIC = {
  journal: <BookOpen className="ic" aria-hidden="true" />,
  trades: <Image className="ic" aria-hidden="true" />,
  analytics: <BarChart3 className="ic" aria-hidden="true" />,
  prop: <Landmark className="ic" aria-hidden="true" />,
  risk: <ShieldCheck className="ic" aria-hidden="true" />,
};

export default function Dashboard({ navigate, session }) {
  const initial = useMemo(() => loadData(session), [session]);
  const [db, setDb] = useState(initial.db);
  const [settings, setSettings] = useState(() => loadSettings(session));
  const [view, setView] = useState("journal");
  const [syncStatus, setSyncStatus] = useState(session?.demo ? "Demo data" : "Local only");
  const [sideOpen, setSideOpen] = useState(false);
  const [drawer, setDrawer] = useState(null); // {type:'trade'|'account', id}
  const [modal, setModal] = useState(null); // {type, ...}
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const [reviewId, setReviewId] = useState(null);
  const [lightboxTrade, setLightboxTrade] = useState(null);
  const [profile, setProfile] = useState(() => fallbackProfile(session));
  const dbRef = useRef(db);
  dbRef.current = db;
  const toastTimer = useRef(null);
  const impRef = useRef(null);

  const toast = useCallback(msg => {
    setToastMsg(msg); setToastOn(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastOn(false), 2600);
  }, []);

  const cloudRef = useRef(null);
  if (!cloudRef.current) {
    cloudRef.current = new CloudSync({
      getDb: () => dbRef.current,
      setDb: next => { dbRef.current = next; setDb(next); },
      setSync: setSyncStatus,
      storageKey: initial.storageKey,
      demoMode: !!session?.demo,
      session,
    });
  }

  useEffect(() => { cloudRef.current.initCloud(initial.freshLocal); }, [initial.freshLocal]);
  useEffect(() => { let live = true; loadProfile(session).then(p => { if (live) setProfile(p); }); return () => { live = false; }; }, [session]);
  useEffect(() => { let live = true; loadCloudSettings(session).then(s => { if (live && s) setSettings(s); }); return () => { live = false; }; }, [session]);

  const commit = useCallback(next => {
    dbRef.current = next;
    setDb(next);
    cloudRef.current.save(next);
  }, []);

  const onSettings = useCallback(next => { setSettings(next); saveSettings(next, session); }, [session]);

  const goView = v => { setView(v); setSideOpen(false); window.scrollTo(0, 0); };

  const openTrade = id => setDrawer({ type: "trade", id });
  const openAccount = id => setDrawer({ type: "account", id });
  const openReview = id => { setReviewId(id); setView("review"); window.scrollTo(0, 0); };

  const saveTrade = (tt, editingId) => {
    const withC = { ...tt, ...calc(tt) };
    let next, savedId;
    if (editingId) {
      savedId = editingId;
      next = { ...db, trades: db.trades.map(x => x.id === editingId ? { ...x, ...withC } : x) };
    } else {
      savedId = Math.max(0, ...db.trades.map(x => x.id)) + 1;
      next = { ...db, trades: [...db.trades, { ...withC, id: savedId }] };
    }
    commit(next);
    setModal(null);
    setDrawer({ type: "trade", id: savedId });
    toast(editingId ? "Trade updated" : "Trade saved");
  };

  const saveAccount = (o, editingId) => {
    let next;
    if (editingId) next = { ...db, accounts: db.accounts.map(a => a.id === editingId ? { ...a, ...o } : a) };
    else next = { ...db, accounts: [...db.accounts, { ...o, id: Math.max(0, ...db.accounts.map(x => x.id)) + 1 }] };
    commit(next);
    setModal(null);
  };

  const deleteAccount = a => setModal({
    type: "confirm", msg: "Delete this account?",
    onYes: () => {
      commit({ trades: db.trades.map(t => t.accountId === a.id ? { ...t, accountId: null } : t), accounts: db.accounts.filter(x => x.id !== a.id) });
      setDrawer(null); setModal(null);
    },
  });

  const saveReview = (id, patch) => {
    const next = { ...db, trades: db.trades.map(x => x.id === id ? { ...x, ...patch } : x) };
    commit(next);
    return next;
  };

  const exportBackup = () => downloadBlob(new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }), "trade-journal-backup.json");

  const onImportFile = e => {
    const file = e.target.files[0];
    if (!file) return;
    file.text().then(txt => {
      try {
        const o = JSON.parse(txt);
        if (!Array.isArray(o.trades) || !Array.isArray(o.accounts)) throw 0;
        o.trades.forEach(t => Object.assign(t, calc(t)));
        commit(o);
        alert("Backup imported.");
      } catch (_) { alert("That file is not a valid Trade Journal backup."); }
    });
    e.target.value = "";
  };

  const s = stats(db.trades);
  const drawerTrade = drawer && drawer.type === "trade" ? db.trades.find(x => x.id === drawer.id) : null;
  const drawerAccount = drawer && drawer.type === "account" ? db.accounts.find(x => x.id === drawer.id) : null;
  const syncCls = syncStatus === "Synced" ? "ok" : syncStatus === "Offline" ? "off" : "";

  return (
    <Tabs value={view} onValueChange={goView}>
    <div className="app-page" data-theme={settings.theme === "light" ? "light" : "dark"}>
      <div id="app">
        <aside id="side" className={sideOpen ? "on" : ""}>
          <Link className="brand" href="/" style={{ textDecoration: "none", color: "inherit" }}>
            <div className="logo"><ArrowUpRight aria-hidden="true" /></div>
            <div><b>Trade Journal</b><small>Forex · Gold · Prop firm</small></div>
          </Link>
          <button className="btn" onClick={() => setModal({ type: "log", trade: null })}>+ Log trade</button>
          <button className="btn2 themebtn" onClick={() => onSettings({ ...settings, theme: settings.theme === "light" ? "dark" : "light" })} aria-label="Toggle light and dark mode">{settings.theme === "light" ? "Dark mode" : "Light mode"}</button>
          <div className="navlab">MENU</div>
          <TabsList id="nav" aria-label="Dashboard sections" className="flex h-auto flex-col items-stretch bg-transparent p-0">
            {NAV.map(([k, t, sub]) => (
              <TabsTrigger key={k} value={k} className={`nav ${(view === k || (view === "review" && k === "trades")) ? "on" : ""}`}>
                <span className="nic">{NAVIC[k]}<span><b>{t}</b><small>{sub}</small></span></span>
                {(k === "journal" || k === "trades") && <span className="badge">{db.trades.length}</span>}
                {k === "prop" && <span className="badge">{db.accounts.length}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="snap">
            <div className="mut" style={{ fontSize: 11, letterSpacing: ".1em" }}>NET P&amp;L · ALL TIME</div>
            <div className={`v mono ${s.net >= 0 ? "pos" : "neg"}`}>{settings.hide ? "••••" : (s.net < 0 ? "-" : "+") + "$" + Math.abs(s.net).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div className="mut">{s.n} trades logged</div>
          </div>
          <div className="profilecard">
            {profile.avatar_url ? <img className="avatar" src={profile.avatar_url} alt="" /> : <span className="avatar">{initials(profile.display_name, profile.email || session?.email)}</span>}
            <span className="profilemeta"><b>{profile.display_name || "Trader"}</b><small>{session?.demo ? "Demo journal" : (profile.email || session?.email || "Signed in")}</small></span>
            {session?.demo
              ? <button className="profileedit" onClick={() => navigate("login")}>Sign in</button>
              : <button className="profileedit" onClick={() => setModal({ type: "profile" })}>Edit</button>}
          </div>
          <div className="data">
            <div className="navlab">DATA</div>
            <button onClick={exportBackup}>Export backup (JSON)</button>
            <button onClick={() => impRef.current && impRef.current.click()}>Import backup…</button>
            {session?.demo && <button onClick={() => setModal({ type: "confirm", msg: "Replace current data with demo data?", onYes: () => { const d = demo(); d.trades.forEach(t => Object.assign(t, calc(t))); commit(d); setModal(null); } })}>Load demo data</button>}
            <div id="syncStat" className={syncCls}>● {syncStatus === "Synced" ? "Cloud synced" : syncStatus}</div>
            <button className="danger" onClick={() => setModal({ type: "confirm", msg: "Clear all trades and accounts?", onYes: () => { commit({ trades: [], accounts: [] }); setModal(null); } })}>Clear all data</button>
            <button onClick={async () => { await signOutEverywhere(); navigate("login"); }}>Log out</button>
          </div>
          <Input type="file" ref={impRef} accept=".json" hidden onChange={onImportFile} />
        </aside>

        <main id="main" className={view === "review" ? "reviewwide" : ""}>
          <button className="btn2" id="burger" onClick={() => setSideOpen(o => !o)}><Menu size={16} aria-hidden="true" /> Menu</button>
          <div id="view">
            <TabsContent value={view} className="viewwrap" key={view}>
              {view === "journal" && (
                <Journal db={db} settings={settings} onSettings={onSettings} profileName={profile.display_name}
                  onAddTrade={() => setModal({ type: "log", trade: null })}
                  onOpenBalance={() => setModal({ type: "balance" })}
                  onOpenCustomize={() => setModal({ type: "customize" })}
                  onOpenTrade={openTrade}
                  onViewAll={() => goView("trades")} />
              )}
              {view === "trades" && (
                <Trades db={db}
                  onAddTrade={() => setModal({ type: "log", trade: null })}
                  onOpenReview={openReview}
                  onShare={t => setModal({ type: "share", trade: t })}
                  onDeleteAll={() => setModal({ type: "deleteAll" })} />
              )}
              {view === "review" && (
                <Review db={db} settings={settings} reviewId={reviewId} setReviewId={setReviewId}
                  onBack={() => goView("trades")}
                  onShare={t => setModal({ type: "share", trade: t })}
                  onEdit={t => setModal({ type: "log", trade: t })}
                  onSaveReview={saveReview}
                  onLightbox={setLightboxTrade}
                  toast={toast} />
              )}
              {view === "analytics" && <Analytics db={db} settings={settings} onOpenReview={openReview} toast={toast} />}
              {view === "prop" && (
                <Prop db={db}
                  onAddAccount={() => setModal({ type: "account", account: null })}
                  onOpenAccount={openAccount}
                  onEditAccount={a => setModal({ type: "account", account: a })}
                  onDeleteAccount={deleteAccount} />
              )}
              {view === "risk" && <Risk db={db} />}
            </TabsContent>
          </div>
        </main>
      </div>

      <div id="scrim" className={drawer ? "on" : ""} onClick={() => setDrawer(null)} />
      <aside id="drawer" className={drawer ? "on" : ""}>
        {drawerTrade && (
          <TradeDrawer trade={drawerTrade} db={db} onClose={() => setDrawer(null)}
            onEdit={t => setModal({ type: "log", trade: t })}
            onShare={t => setModal({ type: "share", trade: t })}
            onDuplicate={t => {
              const c = JSON.parse(JSON.stringify(t));
              c.id = Math.max(0, ...db.trades.map(x => x.id)) + 1;
              commit({ ...db, trades: [...db.trades, c] });
              setDrawer({ type: "trade", id: c.id });
            }}
            onDelete={t => setModal({
              type: "confirm", msg: "Delete this trade?",
              onYes: () => { commit({ ...db, trades: db.trades.filter(x => x.id !== t.id) }); setDrawer(null); setModal(null); },
            })} />
        )}
        {drawerAccount && (
          <AccountDrawer account={drawerAccount} db={db} accStatsFn={accStats} statsFn={stats} onClose={() => setDrawer(null)}
            onEdit={a => setModal({ type: "account", account: a })}
            onDelete={deleteAccount}
            onOpenTrade={openTrade} />
        )}
      </aside>

      <div id="toast" role="status" className={toastOn ? "on" : ""}>{toastMsg}</div>

      {modal && modal.type === "confirm" && <ConfirmModal msg={modal.msg} onCancel={() => setModal(null)} onYes={modal.onYes} />}
      {modal && modal.type === "balance" && (
        <BalanceModal settings={settings} onClose={() => setModal(null)}
          onSave={v => { onSettings({ ...settings, balance: v }); setModal(null); toast("Starting balance saved"); }}
          onRemove={() => { onSettings({ ...settings, balance: null }); setModal(null); }} />
      )}
      {modal && modal.type === "customize" && (
        <CustomizeModal settings={settings} onClose={() => setModal(null)}
          onToggle={(k, checked) => onSettings({ ...settings, sections: { ...settings.sections, [k]: checked } })} />
      )}
      {modal && modal.type === "log" && <LogTradeModal trade={modal.trade} db={db} onClose={() => setModal(null)} onSave={saveTrade} />}
      {modal && modal.type === "account" && <AccountFormModal account={modal.account} onClose={() => setModal(null)} onSave={saveAccount} />}
      {modal && modal.type === "profile" && (
        <ProfileModal profile={profile} session={session} onClose={() => setModal(null)}
          onSave={async fields => {
            try {
              const saved = await saveProfile(session, fields);
              setProfile(saved); setModal(null); toast("Profile updated");
            } catch (_) { toast("Profile saved locally — cloud update failed"); setProfile({ ...profile, ...fields }); setModal(null); }
          }} />
      )}
      {modal && modal.type === "share" && <ShareModal trade={modal.trade} db={db} defaultName={profile.display_name} onClose={() => setModal(null)} />}
      {modal && modal.type === "db" && (
        <DbPanelModal syncStatus={syncStatus} onClose={() => setModal(null)}
          onDisconnect={() => { cloudRef.current.disconnect(); setModal(null); }}
          onConnect={(url, key) => { localStorage.setItem(SBK, JSON.stringify({ url, key })); setModal(null); cloudRef.current.initCloud(false); }} />
      )}
      {modal && modal.type === "deleteAll" && (
        <DeleteAllTradesModal count={db.trades.length} onClose={() => setModal(null)}
          onConfirm={() => { commit({ ...db, trades: [] }); setModal(null); toast("All trades deleted"); }} />
      )}
      {lightboxTrade && <Lightbox trade={lightboxTrade} onClose={() => setLightboxTrade(null)} />}
    </div>
    </Tabs>
  );
}
