import Input from "../ui/input.tsx";
import Textarea from "../ui/textarea.tsx";
import Select from "../ui/select.tsx";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "../ui/field.tsx";
import { useEffect, useRef, useState } from "react";
import { INST, SETUPS, fmt$, fmtP, dstr, calc, drawShare, downloadBlob, drawLine, thumbSVG, sparkPath } from "../../lib/logic.ts";
import { SB_SQL, sbCfg, LSN } from "../../lib/storage.ts";

export function TradeThumb({ trade }) {
  if (trade.screenshot) return <img src={trade.screenshot} alt="trade screenshot" />;
  return <span dangerouslySetInnerHTML={{ __html: thumbSVG(trade) }} />;
}

export function Sparkline({ values, w = 104, h = 40 }) {
  const d = sparkPath(values, w, h);
  if (!d) return null;
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <path className="area" d={`${d} L${w} ${h} L0 ${h} Z`} fill="rgba(61,220,151,.10)" />
      <path className="line" pathLength="100" d={d} fill="none" stroke="#3ddc97" strokeWidth="1.8" />
    </svg>
  );
}

export function TradeDrawer({ trade, db, onClose, onEdit, onShare, onDuplicate, onDelete }) {
  const t = trade;
  const d = INST[t.instrument].d;
  const acc = db.accounts.find(a => a.id === t.accountId);
  const pts = (t.exit - t.entry) * (t.direction === "Long" ? 1 : -1);
  const dt = new Date(t.close);
  const tm = dt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return (
    <>
      <div className="body" id="drawerBody">
        <div className="rowb">
          <div>
            <h2 style={{ fontSize: 20 }}>{t.instrument} <span className={`pill ${t.direction === "Long" ? "g" : "r"}`}>{t.direction === "Long" ? "▲" : "▼"} {t.direction.toUpperCase()}</span> <span className="pill n">{t.setup}</span></h2>
            <div className="mut" style={{ marginTop: 4 }}>{dstr(t.close)} · {tm} · {acc ? acc.name : "Unlinked"}</div>
          </div>
          <button className="btn2" onClick={onClose}>✕</button>
        </div>
        <div className={`hero ${t.pnl >= 0 ? "win" : "lose"}`}>
          <div className="rowb">
            <div>
              <div className="mut" style={{ fontSize: 11, letterSpacing: ".12em" }}>NET P&amp;L</div>
              <div className={`mono ${t.pnl >= 0 ? "pos" : "neg"}`} style={{ fontSize: 34, fontWeight: 800, margin: "6px 0" }}>{fmt$(t.pnl)}</div>
              <span className={`pill ${t.pnl >= 0 ? "g" : "r"}`}>{t.r >= 0 ? "+" : ""}{t.r.toFixed(2)}R</span>{" "}
              <span className={t.pnl >= 0 ? "pos" : "neg"} style={{ fontSize: 13 }}>{t.pnl >= 0 ? "Winning" : "Losing"} trade</span>
            </div>
            <div style={{ textAlign: "center" }}><div className="gradec" style={{ color: "var(--amb)" }}>{t.grade}</div><div className="mut" style={{ fontSize: 10, letterSpacing: ".12em", marginTop: 5 }}>GRADE</div></div>
          </div>
        </div>
        <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid var(--line)" }}><TradeThumb trade={t} /></div>
        <div className="seclab">EXECUTION</div>
        <div className="exec">
          <div className="kv"><span>Entry</span><b className="mono">{fmtP(t.entry, d)}</b></div>
          <div className="kv"><span>Exit</span><b><span className={`pill ${pts >= 0 ? "g" : "r"}`}>{pts >= 0 ? "+" : ""}{pts.toFixed(d)} pts</span> <span className="mono">{fmtP(t.exit, d)}</span></b></div>
          <div className="kv"><span>Size</span><b className="mono">{t.lots} lots</b></div>
          <div className="kv"><span>Stop loss</span><b className="mono">{fmtP(t.stop, d)}</b></div>
          <div className="kv"><span>Target</span><b className="mono">{fmtP(t.target, d)}</b></div>
          <div className="kv"><span>Risk</span><b className="mono">{fmt$(t.risk)}</b></div>
          <div className="kv"><span>Planned RR</span><b className="mono">{t.rr.toFixed(2)} : 1</b></div>
          <div className="kv"><span>Account</span><b>{acc ? acc.name : "Unlinked"}</b></div>
          <div className="kv"><span>Opened / Closed</span><b>{dstr(t.open)} → {dstr(t.close)}</b></div>
        </div>
        <div className="seclab">REVIEW</div>
        <div className="exec">
          <div className="kv"><span>Tags</span><b>{(t.tags || []).join(", ") || "—"}</b></div>
          <div className="kv"><span>Mistakes</span><b>{(t.mistakes || []).join(", ") || "None"}</b></div>
        </div>
        <p style={{ marginTop: 12 }}>{t.notes || <span className="mut">No notes.</span>}</p>
      </div>
      <div className="foot" id="drawerFoot">
        <button className="btn" style={{ flex: 1 }} onClick={() => onEdit(t)}>Edit trade</button>
        <button className="btn2" onClick={() => onShare(t)}>Share</button>
        <button className="btn2" onClick={() => onDuplicate(t)}>Duplicate</button>
        <button className="btn2 danger" style={{ background: "#3a1620", borderColor: "#5c2430" }} onClick={() => onDelete(t)}>Delete</button>
      </div>
    </>
  );
}

export function AccountDrawer({ account, db, accStatsFn, statsFn, onClose, onEdit, onDelete, onOpenTrade }) {
  const a = account;
  const s = accStatsFn(db, a);
  const st = statsFn(s.ts);
  let run = a.size;
  const series = [a.size, ...s.ts.slice().sort((x, y) => new Date(x.close) - new Date(y.close)).map(t => run += t.pnl)];
  const cvRef = useRef(null);
  useEffect(() => { drawLine(cvRef.current, series, s.floor); });
  const warn = s.status === "Active" && Math.abs(Math.min(0, s.today)) / s.dailyLim >= .7;
  return (
    <>
      <div className="body" id="drawerBody">
        <div className="rowb">
          <div><h2>{a.name}</h2><div className="mut">{a.firm} · {a.type} drawdown</div></div>
          <button className="btn2" onClick={onClose}>✕</button>
        </div>
        {warn && <div className="warnbox">Warning: today's loss is {(Math.abs(Math.min(0, s.today)) / s.dailyLim * 100).toFixed(0)}% of the daily limit.</div>}
        <div className="card" style={{ textAlign: "center", marginTop: 10 }}>
          <div className="mut">BALANCE</div>
          <div className="mono" style={{ fontSize: 32, fontWeight: 800 }}>{fmt$(s.bal).replace("+", "")}</div>
          <div className={`${s.profit >= 0 ? "pos" : "neg"} mono`}>{fmt$(s.profit)} ({s.ret >= 0 ? "+" : ""}{s.ret.toFixed(2)}%)</div>
        </div>
        <canvas className="chart" ref={cvRef} style={{ height: 170, marginTop: 12 }} />
        <div className="kv"><span>Net after fees/payouts</span><b className="mono">{fmt$(s.netAfter)}</b></div>
        <div className="kv"><span>Today</span><b className={`mono ${s.today >= 0 ? "pos" : "neg"}`}>{fmt$(s.today)}</b></div>
        <div className="kv"><span>Buffer</span><b className="mono">{fmt$(s.buffer)}</b></div>
        <div className="kv"><span>Drawdown floor</span><b className="mono">{fmt$(s.floor)}</b></div>
        <div className="kv"><span>Peak balance</span><b className="mono">{fmt$(s.peak)}</b></div>
        <div className="kv"><span>Status</span><b>{s.status}</b></div>
        <h3 style={{ margin: "14px 0 4px" }}>Account stats</h3>
        <div className="kv"><span>Trades</span><b>{st.n}</b></div>
        <div className="kv"><span>Win rate</span><b>{st.wr.toFixed(1)}%</b></div>
        <div className="kv"><span>Profit factor</span><b>{st.pf.toFixed(2)}</b></div>
        <div className="kv"><span>Avg R</span><b>{st.avgR >= 0 ? "+" : ""}{st.avgR.toFixed(2)}R</b></div>
        <h3 style={{ margin: "14px 0 4px" }}>Rules</h3>
        <div className="kv"><span>Daily loss limit</span><b>{a.dailyPct}% ({fmt$(s.dailyLim)})</b></div>
        <div className="kv"><span>Max loss</span><b>{a.maxPct}%</b></div>
        <div className="kv"><span>Profit target</span><b>{a.targetPct ? a.targetPct + "%" : "—"}</b></div>
        <div className="kv"><span>Fee / payouts</span><b className="mono">{fmt$(a.fee)} / {fmt$(a.payouts || 0)}</b></div>
        <h3 style={{ margin: "14px 0 4px" }}>Linked trades</h3>
        {s.ts.slice().sort((x, y) => new Date(y.close) - new Date(x.close)).slice(0, 15).map(t => (
          <div className="kv" key={t.id} style={{ cursor: "pointer" }} onClick={() => onOpenTrade(t.id)}>
            <span>{dstr(t.close)} {t.instrument}</span>
            <b className={`mono ${t.pnl >= 0 ? "pos" : "neg"}`}>{fmt$(t.pnl)}</b>
          </div>
        ))}
        {!s.ts.length && <p className="mut">No linked trades.</p>}
      </div>
      <div className="foot" id="drawerFoot">
        <button className="btn2" onClick={() => onEdit(a)}>Edit account</button>
        <button className="btn2 danger" onClick={() => onDelete(a)}>Delete</button>
      </div>
    </>
  );
}

export function Modal({ open, onClose, children, foot }) {
  return (
    <div className={`modal${open ? " on" : ""}`} id="modal" onClick={e => { if (e.target.id === "modal") onClose(); }}>
      <div className="mbox">
        <div className="body" id="modalBody">{children}</div>
        <div className="foot" id="modalFoot">{foot}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({ msg, onCancel, onYes }) {
  return (
    <Modal open onClose={onCancel} foot={<><button className="btn2" onClick={onCancel}>Cancel</button><button className="btn" onClick={onYes}>Yes</button></>}>
      <h2>Are you sure?</h2>
      <p className="mut" style={{ marginTop: 8 }}>{msg}</p>
    </Modal>
  );
}

export function BalanceModal({ settings, onClose, onSave, onRemove }) {
  const [val, setVal] = useState(settings.balance || "");
  return (
    <Modal open onClose={onClose} foot={<>
      <button className="btn2" onClick={onClose}>Cancel</button>
      {settings.balance ? <button className="btn2 danger" onClick={onRemove}>Remove</button> : null}
      <button className="btn" onClick={() => { const v = +val; if (!(v > 0)) { alert("Enter a starting balance above 0."); return; } onSave(v); }}>Save balance</button>
    </>}>
      <h2>{settings.balance ? "Edit" : "Set"} starting balance</h2>
      <div className="fgrid" style={{ marginTop: 14 }}>
        <label className="full">Starting balance ($)<Input type="number" min="0" step="any" value={val} placeholder="e.g. 100000" onChange={e => setVal(e.target.value)} /></label>
      </div>
      <p className="mut" style={{ marginTop: 10 }}>Return % and drawdown % are measured against this balance.</p>
    </Modal>
  );
}

export function CustomizeModal({ settings, onClose, onToggle }) {
  const secs = [["edge", "Edge Score"], ["kpis", "KPI cards"], ["calendar", "P&L Calendar"], ["performance", "Performance"], ["recent", "Recent Trades"]];
  return (
    <Modal open onClose={onClose} foot={<button className="btn" onClick={onClose}>Done</button>}>
      <h2>Customize dashboard</h2>
      <p className="mut" style={{ margin: "8px 0" }}>Choose which sections show on the dashboard.</p>
      <FieldSet>
        <FieldLegend className="sr-only">Dashboard sections</FieldLegend>
        <FieldGroup className="gap-0">
          {secs.map(([k, t]) => (
            <Field className="chk flex-row items-center gap-3" key={k}>
              <Input id={`section-${k}`} className="size-4 shrink-0 p-0" type="checkbox" checked={!!settings.sections[k]} onChange={e => onToggle(k, e.target.checked)} />
              <FieldLabel htmlFor={`section-${k}`} className="cursor-pointer">{t}</FieldLabel>
            </Field>
          ))}
        </FieldGroup>
      </FieldSet>
    </Modal>
  );
}

export function ProfileModal({ profile, session, onClose, onSave }) {
  const [f, setF] = useState({
    display_name: profile?.display_name || "",
    avatar_url: profile?.avatar_url || "",
    bio: profile?.bio || "",
    trading_focus: profile?.trading_focus || "Gold",
    timezone: profile?.timezone || "Asia/Kathmandu",
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  const zones = ["Asia/Kathmandu", "Asia/Kolkata", "Asia/Dubai", "Europe/London", "America/New_York", "UTC"];
  return (
    <Modal open onClose={onClose} foot={<>
      <button className="btn2" onClick={onClose}>Cancel</button>
      <button className="btn" disabled={saving} onClick={async () => {
        if (!f.display_name.trim()) { alert("Enter your display name."); return; }
        setSaving(true);
        try { await onSave(f); } finally { setSaving(false); }
      }}>{saving ? "Saving…" : "Save profile"}</button>
    </>}>
      <h2>Your profile</h2>
      <p className="mut" style={{ margin: "8px 0" }}>This name and photo show in your journal and on share cards.</p>
      <div className="profilehead">
        {f.avatar_url ? <img className="avatarlg" src={f.avatar_url} alt="" /> : <span className="avatarlg">{(f.display_name || session?.email || "T").trim().charAt(0).toUpperCase()}</span>}
        <span><b>{f.display_name || "Trader"}</b><small>{session?.email || profile?.email || ""}</small></span>
      </div>
      <FieldGroup className="fgrid" style={{ marginTop: 14 }}>
        <Field className="full"><FieldLabel htmlFor="profile-name">Display name</FieldLabel><Input id="profile-name" value={f.display_name} placeholder="Your name" onChange={e => set("display_name", e.target.value)} /></Field>
        <Field className="full"><FieldLabel htmlFor="profile-email">Email</FieldLabel><Input id="profile-email" value={session?.email || profile?.email || ""} readOnly /></Field>
        <Field className="full"><FieldLabel htmlFor="profile-avatar">Profile photo URL</FieldLabel><Input id="profile-avatar" value={f.avatar_url} placeholder="Paste an image link (optional)" onChange={e => set("avatar_url", e.target.value)} /></Field>
        <Field><FieldLabel htmlFor="profile-focus">Trading focus</FieldLabel><Select id="profile-focus" value={f.trading_focus} onChange={e => set("trading_focus", e.target.value)}><option>Gold</option><option>Forex</option><option>Prop firm</option><option>Indices</option><option>Crypto</option></Select></Field>
        <Field><FieldLabel htmlFor="profile-timezone">Timezone</FieldLabel><Select id="profile-timezone" value={zones.includes(f.timezone) ? f.timezone : "Asia/Kathmandu"} onChange={e => set("timezone", e.target.value)}>{zones.map(z => <option key={z}>{z}</option>)}</Select></Field>
        <Field className="full"><FieldLabel htmlFor="profile-bio">Bio</FieldLabel><Textarea id="profile-bio" rows="3" value={f.bio} placeholder="Short note about your trading…" onChange={e => set("bio", e.target.value)} /></Field>
      </FieldGroup>
    </Modal>
  );
}

export function LogTradeModal({ trade, db, onClose, onSave }) {
  const editing = trade ? trade.id : null;
  const v = trade || { instrument: "XAUUSD", direction: "Long", open: new Date().toISOString().slice(0, 16), close: new Date().toISOString().slice(0, 16), entry: "", exit: "", stop: "", target: "", lots: 0.5, setup: SETUPS[0], grade: "B", tags: [], notes: "", mistakes: [], accountId: "" };
  const [f, setF] = useState({
    instrument: v.instrument, direction: v.direction,
    open: String(v.open).slice(0, 16), close: String(v.close).slice(0, 16),
    entry: v.entry, exit: v.exit, stop: v.stop, target: v.target, lots: v.lots,
    accountId: v.accountId == null ? "" : v.accountId, setup: v.setup, grade: v.grade,
    tags: (v.tags || []).join(", "), mistakes: (v.mistakes || []).join(", "), notes: v.notes || "",
  });
  const [shot, setShot] = useState(trade ? trade.screenshot || "" : "");
  const set = (k, val) => setF(s => ({ ...s, [k]: val }));
  const safeISO = v => { const d = new Date(v); return isNaN(d) ? new Date().toISOString() : d.toISOString(); };
  const read = () => ({
    instrument: f.instrument, direction: f.direction,
    open: safeISO(f.open), close: safeISO(f.close),
    entry: +f.entry, exit: +f.exit, stop: +f.stop, target: +f.target, lots: +f.lots,
    setup: f.setup, grade: f.grade,
    tags: f.tags.split(",").map(s => s.trim()).filter(Boolean),
    mistakes: f.mistakes.split(",").map(s => s.trim()).filter(Boolean),
    notes: f.notes, accountId: f.accountId ? +f.accountId : null, screenshot: shot,
  });
  const c = calc(read());
  const setShotFile = file => {
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      const sc = Math.min(1, 900 / img.width);
      cv.width = img.width * sc; cv.height = img.height * sc;
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      setShot(cv.toDataURL("image/jpeg", .72));
    };
    img.src = URL.createObjectURL(file);
  };
  return (
    <Modal open onClose={onClose} foot={<>
      <button className="btn2" onClick={onClose}>Cancel</button>
      <button className="btn" onClick={() => { const tt = read(); if (!tt.entry || !tt.exit || !tt.stop || !tt.lots) { alert("Entry, exit, stop and lots are required."); return; } onSave(tt, editing); }}>Save trade</button>
    </>}>
      <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); setShotFile(e.dataTransfer.files[0]); }} onPaste={e => { const file = [...e.clipboardData.files][0]; if (file) setShotFile(file); }}>
        <h2>{trade ? "Edit" : "Log"} trade</h2>
        <div className="fgrid" style={{ marginTop: 14 }}>
          <label>Instrument<Select value={f.instrument} onChange={e => set("instrument", e.target.value)}>{Object.keys(INST).map(i => <option key={i}>{i}</option>)}</Select></label>
          <label>Direction<Select value={f.direction} onChange={e => set("direction", e.target.value)}><option>Long</option><option>Short</option></Select></label>
          <label>Opened<Input type="datetime-local" value={f.open} onChange={e => set("open", e.target.value)} /></label>
          <label>Closed<Input type="datetime-local" value={f.close} onChange={e => set("close", e.target.value)} /></label>
          <label>Entry<Input type="number" step="any" value={f.entry} onChange={e => set("entry", e.target.value)} /></label>
          <label>Exit<Input type="number" step="any" value={f.exit} onChange={e => set("exit", e.target.value)} /></label>
          <label>Stop<Input type="number" step="any" value={f.stop} onChange={e => set("stop", e.target.value)} /></label>
          <label>Target<Input type="number" step="any" value={f.target} onChange={e => set("target", e.target.value)} /></label>
          <label>Lots<Input type="number" step="any" value={f.lots} onChange={e => set("lots", e.target.value)} /></label>
          <label>Account<Select value={f.accountId} onChange={e => set("accountId", e.target.value)}><option value="">Unlinked</option>{db.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></label>
          <label>Setup<Select value={f.setup} onChange={e => set("setup", e.target.value)}>{SETUPS.map(s => <option key={s}>{s}</option>)}</Select></label>
          <label>Grade<Select value={f.grade} onChange={e => set("grade", e.target.value)}>{["A", "B", "C", "D", "F"].map(g => <option key={g}>{g}</option>)}</Select></label>
          <label>Tags (comma separated)<Input value={f.tags} onChange={e => set("tags", e.target.value)} /></label>
          <label>Mistakes (comma separated)<Input value={f.mistakes} onChange={e => set("mistakes", e.target.value)} /></label>
          <label className="full">Notes<Textarea rows="3" value={f.notes} onChange={e => set("notes", e.target.value)} /></label>
          <label className="full">Screenshot (paste, drag or choose)<Input type="file" accept="image/*" onChange={e => setShotFile(e.target.files[0])} /></label>
          <div className="full">{shot ? <img src={shot} alt="" style={{ maxWidth: "100%", borderRadius: 10 }} /> : null}</div>
          <div className="full card">
            <div className="kv"><span>Preview P&amp;L</span><b className={`mono ${c.pnl >= 0 ? "pos" : "neg"}`}>{fmt$(c.pnl)}</b></div>
            <div className="kv"><span>R multiple</span><b className="mono">{c.r >= 0 ? "+" : ""}{c.r.toFixed(2)}R</b></div>
            <div className="kv"><span>Planned RR</span><b className="mono">{c.rr.toFixed(2)} : 1</b></div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function AccountFormModal({ account, onClose, onSave }) {
  const v = account || { name: "", firm: "", size: 10000, type: "Static", dailyPct: 5, maxPct: 10, targetPct: 10, fee: 0, payouts: 0 };
  const [f, setF] = useState({ ...v });
  const set = (k, val) => setF(s => ({ ...s, [k]: val }));
  return (
    <Modal open onClose={onClose} foot={<>
      <button className="btn2" onClick={onClose}>Cancel</button>
      <button className="btn" onClick={() => onSave({
        name: f.name || "Account", firm: f.firm, size: +f.size || 0, type: f.type,
        dailyPct: +f.dailyPct || 5, maxPct: +f.maxPct || 10, targetPct: +f.targetPct || 0,
        fee: +f.fee || 0, payouts: +f.payouts || 0, start: new Date().toISOString().slice(0, 10),
      }, account ? account.id : null)}>Save account</button>
    </>}>
      <h2>{account ? "Edit" : "Add"} account</h2>
      <div className="fgrid" style={{ marginTop: 14 }}>
        <label>Name<Input value={f.name} onChange={e => set("name", e.target.value)} /></label>
        <label>Firm<Input value={f.firm} onChange={e => set("firm", e.target.value)} /></label>
        <label>Size<Input type="number" value={f.size} onChange={e => set("size", e.target.value)} /></label>
        <label>Drawdown type<Select value={f.type} onChange={e => set("type", e.target.value)}><option>Static</option><option>Trailing</option></Select></label>
        <label>Daily loss %<Input type="number" step="any" value={f.dailyPct} onChange={e => set("dailyPct", e.target.value)} /></label>
        <label>Max loss %<Input type="number" step="any" value={f.maxPct} onChange={e => set("maxPct", e.target.value)} /></label>
        <label>Profit target %<Input type="number" step="any" value={f.targetPct} onChange={e => set("targetPct", e.target.value)} /></label>
        <label>Fee<Input type="number" step="any" value={f.fee} onChange={e => set("fee", e.target.value)} /></label>
        <label>Payouts<Input type="number" step="any" value={f.payouts || 0} onChange={e => set("payouts", e.target.value)} /></label>
      </div>
    </Modal>
  );
}

let lastShareSize = "Post";
export function ShareModal({ trade, db, onClose, defaultName }) {
  const [size, setSizeState] = useState(lastShareSize);
  const setSize = s => { lastShareSize = s; setSizeState(s); };
  const [name, setName] = useState(() => defaultName || localStorage.getItem(LSN) || "Trader");
  const cvRef = useRef(null);
  useEffect(() => { drawShare(cvRef.current, trade, db, size, name); }, [trade, db, size, name]);
  const blob = fn => { drawShare(cvRef.current, trade, db, size, name); cvRef.current.toBlob(fn, "image/png"); };
  return (
    <Modal open onClose={onClose} foot={<>
      <button className="btn2" onClick={onClose}>Close</button>
      <button className="btn2" onClick={() => blob(b => downloadBlob(b, "trade-share.png"))}>Download</button>
      <button className="btn" onClick={() => blob(async b => {
        const file = new File([b], "trade-share.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "Trade P&L" }); } catch (_) {} }
        else downloadBlob(b, "trade-share.png");
      })}>Share</button>
    </>}>
      <h2>Share Trade</h2>
      <canvas ref={cvRef} style={{ width: "100%", borderRadius: 12, marginTop: 12 }} />
      <div className="range" style={{ marginTop: 12, justifyContent: "center" }}>
        {["Story", "Post", "Landscape"].map(s => (
          <button key={s} className={size === s ? "on" : ""} onClick={() => setSize(s)}>{s}<br /><small>{s === "Story" ? "1080×1920" : s === "Post" ? "1080×1080" : "1920×1080"}</small></button>
        ))}
      </div>
      <label style={{ display: "block", marginTop: 12, color: "var(--mut)", fontSize: 12 }}>Display name
        <Input value={name} style={{ marginTop: 5 }} onChange={e => { setName(e.target.value); localStorage.setItem(LSN, e.target.value); }} />
      </label>
    </Modal>
  );
}

export function DbPanelModal({ syncStatus, onClose, onDisconnect, onConnect }) {
  const cfg = sbCfg() || { url: "", key: "" };
  const [url, setUrl] = useState(cfg.url);
  const [key, setKey] = useState(cfg.key);
  const [copied, setCopied] = useState(false);
  const sqlRef = useRef(null);
  const copy = async () => {
    try { await navigator.clipboard.writeText(SB_SQL); setCopied(true); }
    catch (_) { if (sqlRef.current) { sqlRef.current.select(); document.execCommand("copy"); setCopied(true); } }
  };
  return (
    <Modal open onClose={onClose} foot={<>
      <button className="btn2" onClick={copy}>{copied ? "Copied ✓" : "Copy SQL"}</button>
      <button className="btn2" onClick={onDisconnect}>Disconnect</button>
      <button className="btn2" onClick={onClose}>Close</button>
      <button className="btn" onClick={() => {
        const u = url.trim().replace(/\/+$/, ""), k = key.trim();
        if (!u || !k) { alert("Paste your Supabase Project URL and anon public key first."); return; }
        onConnect(u, k);
      }}>Save &amp; connect</button>
    </>}>
      <h2>Database (Supabase)</h2>
      <p className="mut" style={{ margin: "8px 0" }}>Sync your journal to a free Supabase Postgres database so your data is backed up and available on any device. Without a database, everything still works locally in this browser.</p>
      <div className="fgrid" style={{ marginTop: 10 }}>
        <label className="full">Project URL<Input placeholder="https://your-project.supabase.co" value={url} onChange={e => setUrl(e.target.value)} /></label>
        <label className="full">Anon public key<Input placeholder="eyJ…" value={key} onChange={e => setKey(e.target.value)} /></label>
        <label className="full">Run this SQL once in the Supabase SQL editor<Textarea className="sqlbox" ref={sqlRef} readOnly value={SB_SQL} /></label>
      </div>
      <p className="mut" style={{ marginTop: 10 }}>Status: <b>{syncStatus}</b>. Your URL and key are stored only in this browser.</p>
    </Modal>
  );
}

export function DeleteAllTradesModal({ count, onClose, onConfirm }) {
  const [ack, setAck] = useState(false);
  return (
    <Modal open onClose={onClose} foot={<>
      <button className="btn2" onClick={onClose}>Cancel</button>
      <button className="btn" disabled={!ack} onClick={onConfirm}>Delete all {count} trades</button>
    </>}>
      <h2>Delete all trades?</h2>
      <p className="mut" style={{ marginTop: 8, lineHeight: 1.5 }}>This permanently deletes all {count} trades. Accounts, starting balance, break-even threshold and dashboard layout are kept.</p>
      <label className="chk"><Input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} /> I understand this cannot be undone</label>
    </Modal>
  );
}

export function Lightbox({ trade, onClose }) {
  useEffect(() => {
    const kd = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", kd);
    return () => document.removeEventListener("keydown", kd);
  }, [onClose]);
  return (
    <div className="lightbox" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <button className="lbClose" aria-label="Close" onClick={onClose}>✕</button>
      <div className="lbBox">
        {trade.screenshot ? <img src={trade.screenshot} alt="trade screenshot" /> : <div className="lbChart"><TradeThumb trade={trade} /></div>}
      </div>
    </div>
  );
}
