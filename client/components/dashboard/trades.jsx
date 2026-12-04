import { Download, AlertTriangle, Trash2 } from "lucide-react";
import Input from "../ui/input.tsx";
import { useMemo, useState } from "react";
import { fmt$, fmtP, dstr, INST, MKT, tradeEdge, downloadBlob } from "../../lib/logic.ts";
import { AnimatedBar } from "../ui/animation.tsx";

export function TradeRow({ t, onOpen, index }) {
  const dt = new Date(t.close);
  const tm = dt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const nosetup = t.mistakes && t.mistakes.includes("No confirmation");
  return (
    <tr className="click rowin" style={{ "--d": `${Math.min(index * 0.02, 0.3)}s` }} onClick={() => onOpen(t.id)}>
      <td className="dcell"><b>{dstr(t.close)}</b><span>{tm}</span></td>
      <td><b>{t.instrument}</b> <span className={`pill ${t.direction === "Long" ? "g" : "r"}`}>{t.direction.toUpperCase()}</span></td>
      <td><span className="setupn">{t.setup}</span>{nosetup && <span className="nosetup">No setup</span>}</td>
      <td className="mono">{fmtP(t.entry, INST[t.instrument].d)} → {fmtP(t.exit, INST[t.instrument].d)}</td>
      <td className="mono">{t.lots}</td>
      <td><span className="grade">{t.grade}</span></td>
      <td className="mono" style={{ color: "var(--mut)" }}>{t.r >= 0 ? "+" : ""}{t.r.toFixed(2)}R</td>
      <td className={`r mono ${t.pnl >= 0 ? "pos" : "neg"}`} style={{ fontWeight: 700 }}>{fmt$(t.pnl)}</td>
    </tr>
  );
}

export default function Trades({ db, onAddTrade, onOpenReview, onShare, onDeleteAll }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("date");
  const [dir, setDir] = useState(-1);
  const [market, setMarket] = useState("All");
  const [viewMode, setViewMode] = useState("grid");

  const L = useMemo(() => {
    let list = db.trades.slice();
    if (market !== "All") list = list.filter(t => (MKT[t.instrument] || "CFD") === market);
    if (q) { const s = q.toLowerCase(); list = list.filter(t => (t.instrument + " " + (t.setup || "")).toLowerCase().includes(s)); }
    const key = { date: t => new Date(t.close).getTime(), pnl: t => t.pnl, r: t => t.r, symbol: t => t.instrument }[sort];
    list.sort((a, b) => { const ka = key(a), kb = key(b); return (ka < kb ? -1 : ka > kb ? 1 : 0) * dir; });
    return list;
  }, [db, q, sort, dir, market]);

  const onSort = k => { if (sort === k) setDir(d => d * -1); else { setSort(k); setDir(k === "symbol" ? 1 : -1); } };

  return (
    <>
      <div className="rowb">
        <div><h1>Trades</h1><div className="sub" style={{ marginBottom: 0 }}>Every execution, filterable and sortable</div></div>
        <button className="goldbtn" onClick={onAddTrade}>+ Add trade</button>
      </div>
      <div className="trbar">
        <Input placeholder="Search symbol or setup..." value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 270 }} />
        <span className="mut" style={{ fontSize: 11, letterSpacing: ".1em" }}>SORT</span>
        <div className="range">
          {[["date", "Date"], ["pnl", "P&L"], ["r", "R"], ["symbol", "Symbol"]].map(([k, t]) => (
            <button key={k} className={sort === k ? "on" : ""} onClick={() => onSort(k)}>{t}{sort === k ? (dir === -1 ? " ↓" : " ↑") : ""}</button>
          ))}
        </div>
        <div className="range">
          {["All", "Futures", "Stocks", "Forex", "Crypto", "CFD"].map(m => (
            <button key={m} className={market === m ? "on" : ""} onClick={() => setMarket(m)}>{m}</button>
          ))}
        </div>
        <button className="btn2" onClick={() => setViewMode(v => v === "grid" ? "table" : "grid")}>{viewMode === "grid" ? "Table view" : "Card view"}</button>
      </div>

      <div className="tgrid">
        {L.length ? L.map((t, i) => {
          const dt = new Date(t.close);
          const es = tradeEdge(t);
          return (
            <div className="card tcard2 anim-in" key={t.id} style={{ "--d": `${Math.min(i * 0.03, 0.3)}s` }} onClick={() => onOpenReview(t.id)}>
              <div className="rowb">
                <span className="mut">{dt.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} · {dt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
                <button className="iconbtn2" title="Share trade" aria-label="Share trade" onClick={e => { e.stopPropagation(); onShare(t); }}>⇪</button>
              </div>
              <div className="rowb" style={{ marginTop: 10 }}>
                <b style={{ fontSize: 22 }}>{t.instrument}</b>
                <span className={`mono ${t.pnl >= 0 ? "pos" : "neg"}`} style={{ fontSize: 24, fontWeight: 800 }}>{fmt$(t.pnl)}</span>
              </div>
              <div className="rowb" style={{ marginTop: 8 }}>
                <span><span className={`pill ${t.direction === "Long" ? "g" : "r"}`}>{t.direction === "Long" ? "▲" : "▼"} {t.direction.toUpperCase()}</span> <span className="mut">× {t.lots}</span>{t.reviewed && <span className="pill g"> Reviewed ✓</span>}</span>
                <span className={`mono ${t.r >= 0 ? "pos" : "neg"}`}>{t.r >= 0 ? "+" : ""}{t.r.toFixed(2)}R</span>
              </div>
              <div className="edgeRow"><span className="eyebrow">EDGE SCORE</span><b className="mono">{es}</b></div>
              <AnimatedBar pct={es} barClass="goldbar" />
            </div>
          );
        }) : (
          <div className="card" style={{ gridColumn: "1/-1" }}>
            <p className="mut">No trades match{market !== "All" ? " in " + market : ""}. {["Futures", "Stocks", "Crypto"].includes(market) ? `This journal has no ${market.toLowerCase()} trades yet.` : "Try a different search or filter."}</p>
          </div>
        )}
      </div>
      <div className="mut" style={{ marginTop: 10 }}>{L.length} trades</div>

      {viewMode === "table" && (
        <div className="card" style={{ marginTop: 14, padding: 0, overflow: "auto" }}>
          <table>
            <thead><tr><th>DATE</th><th>INSTRUMENT</th><th>SETUP</th><th>ENTRY → EXIT</th><th>SIZE</th><th>GRADE</th><th>R</th><th className="r">P&amp;L</th></tr></thead>
            <tbody>
              {L.length ? L.map((t, i) => <TradeRow key={t.id} t={t} index={i} onOpen={onOpenReview} />) : <tr><td colSpan="8" className="mut">No trades match.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <div className="card dangerzone">
        <div style={{ display: "flex", gap: 12 }}>
          <div className="warnicon"><AlertTriangle aria-hidden="true" /></div>
          <div><b>Danger zone</b><p className="mut" style={{ marginTop: 4, lineHeight: 1.5 }}>Delete every trade in your journal. Your starting balance, break-even threshold, accounts and dashboard layout are all kept — only the trades go.</p></div>
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 14, flexWrap: "wrap" }}>
          <button className="btn2" onClick={() => downloadBlob(new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }), "trade-journal-backup.json")}><Download data-icon="inline-start" /> Download your trades first</button>
          <button className="btn2 danger" style={{ background: "#3a1620", borderColor: "#5c2430" }} onClick={onDeleteAll}><Trash2 data-icon="inline-start" /> Delete all trades</button>
        </div>
      </div>
    </>
  );
}
