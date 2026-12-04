import { SlidersHorizontal } from "lucide-react";
import Input from "../ui/input.tsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { fmt$, FMT, greeting, fmtRangeDate, dashRangeTrades, dashStats, edgeScore, drawEquity, makeFormatters, dstr, fmtDur } from "../../lib/logic.ts";
import { AnimatedNumber, AnimatedBar, AnimatedRing, useReducedMotion, useAnimatedValue } from "../ui/animation.tsx";

function CalendarCard({ db, settings, cursor, setCursor }) {
  const { mny, fmtCompact } = makeFormatters(settings);
  const latest = db.trades.length ? new Date(Math.max(...db.trades.map(t => new Date(t.close)))) : new Date();
  const cur = cursor || { y: latest.getFullYear(), m: latest.getMonth() };
  const { y, m } = cur;
  const first = new Date(y, m, 1), daysIn = new Date(y, m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const sums = {};
  db.trades.forEach(t => { const d = new Date(t.close); if (d.getFullYear() === y && d.getMonth() === m) { const k = d.getDate(); sums[k] = (sums[k] || 0) + t.pnl; } });
  const total = Object.values(sums).reduce((a, b) => a + b, 0);
  const nav = delta => { const d = new Date(y, m + delta, 1); setCursor({ y: d.getFullYear(), m: d.getMonth() }); };
  return (
    <div className="card anim-in" id="calCard">
      <div className="rowb">
        <div className="eyebrow">P&amp;L CALENDAR · {first.toLocaleDateString("en-GB", { month: "long" })}</div>
        <div className="range"><button onClick={() => nav(-1)}>‹</button><button className="on">{first.toLocaleDateString("en-GB", { month: "short" })}</button><button onClick={() => nav(1)}>›</button></div>
      </div>
      <div className="calgrid" key={`${y}-${m}`}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => <div className="caldow" key={d}>{d}</div>)}
        {Array.from({ length: lead }, (_, i) => <div className="calcell empty" key={`e${i}`} />)}
        {Array.from({ length: daysIn }, (_, i) => i + 1).map(d => {
          const v = sums[d];
          return (
            <div className={`calcell ${v == null ? "" : v >= 0 ? "win" : "lose"}`} key={d} style={{ "--d": `${Math.min(d * 0.012, 0.3)}s` }}
              title={`${d} ${first.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}${v == null ? "" : " " + fmt$(v)}`}>
              <div className="cd">{d}</div>
              {v != null && <div className={`cp ${v >= 0 ? "pos" : "neg"}`}>{fmtCompact(v)}</div>}
            </div>
          );
        })}
      </div>
      <div className="mut" style={{ marginTop: 10 }}>Month total{" "}
        <b className={`mono ${total >= 0 ? "pos" : "neg"}`}>{settings.hide ? mny(total) : <AnimatedNumber value={total} fmt="money" />}</b>
      </div>
    </div>
  );
}

function PerfCard({ list, settings, perfTab, setPerfTab }) {
  const { mny } = makeFormatters(settings);
  const groups = {};
  const add = (k, t) => { (groups[k] = groups[k] || []).push(t); };
  list.forEach(t => {
    if (perfTab === "Session") { const h = new Date(t.close).getHours(); add(h < 8 ? "Asia" : h < 16 ? "London" : "New York", t); }
    else if (perfTab === "Weekday") add(new Date(t.close).toLocaleDateString("en-GB", { weekday: "short" }), t);
    else add(t.setup || "No setup", t);
  });
  let rows = Object.entries(groups).map(([k, ts]) => { const s = dashStats(ts, settings); return { k, n: ts.length, net: s.net, wr: s.wr, avgR: s.avgR }; });
  const order = { Asia: 0, London: 1, "New York": 2, Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  rows.sort((a, b) => perfTab === "Setup" ? b.net - a.net : (order[a.k] ?? 9) - (order[b.k] ?? 9));
  const mx = Math.max(...rows.map(r => Math.abs(r.net)), 1);
  return (
    <div className="card anim-in" id="perfCard">
      <div className="rowb">
        <div className="eyebrow">PERFORMANCE BY {perfTab.toUpperCase()}</div>
        <div className="range">{["Session", "Weekday", "Setup"].map(t => <button key={t} className={perfTab === t ? "on" : ""} onClick={() => setPerfTab(t)}>{t}</button>)}</div>
      </div>
      {rows.length ? rows.map(r => (
        <div className="perfrow" key={r.k}>
          <span>{r.k}<br /><small className="mut">{r.n} trades · {r.wr.toFixed(0)}%</small></span>
          <AnimatedBar pct={Math.abs(r.net) / mx * 100} fillClass={r.net < 0 ? "negbar" : ""} />
          <b className={`mono ${r.net >= 0 ? "pos" : "neg"}`} style={{ textAlign: "right" }}>{mny(r.net)}</b>
        </div>
      )) : <p className="mut" style={{ marginTop: 10 }}>No trades in this range.</p>}
    </div>
  );
}

function RecentCard({ list, settings, onOpenTrade, onViewAll }) {
  const { mny } = makeFormatters(settings);
  const rec = list.slice().sort((a, b) => new Date(b.close) - new Date(a.close)).slice(0, 5);
  return (
    <div className="card anim-in" id="recentCard">
      <div className="rowb"><div className="eyebrow">RECENT TRADES</div><button className="linkbtn" onClick={onViewAll}>View all →</button></div>
      {rec.length ? rec.map(t => (
        <div className="recentrow" key={t.id} onClick={() => onOpenTrade(t.id)}>
          <div><b>{t.instrument}</b> <span className="mut">{t.setup || "No setup"}</span>
            <div className="mut" style={{ fontSize: 12 }}>{dstr(t.close)} · {t.direction} · {t.lots} lots</div></div>
          <b className={`mono ${t.pnl >= 0 ? "pos" : "neg"}`}>{mny(t.pnl)}</b>
        </div>
      )) : <p className="mut" style={{ marginTop: 10 }}>No trades in this range.</p>}
    </div>
  );
}

export default function Journal({ db, settings, onSettings, onAddTrade, onOpenBalance, onOpenCustomize, onOpenTrade, onViewAll, profileName }) {
  const rm = useReducedMotion();
  const [dashRange, setDashRange] = useState("ALL");
  const [dashMode, setDashMode] = useState("$");
  const [perfTab, setPerfTab] = useState("Session");
  const [calCursor, setCalCursor] = useState(null);
  const eqRef = useRef(null);
  const prevSeriesRef = useRef(null);

  const { list, start, end } = useMemo(() => dashRangeTrades(db, dashRange), [db, dashRange]);
  const ds = useMemo(() => dashStats(list, settings), [list, settings]);
  const es = useMemo(() => edgeScore(list, ds), [list, ds]);
  const { mny, feeFmt, fmtCompact } = makeFormatters(settings);
  const bal = settings.balance;
  const retPct = bal ? ds.net / bal * 100 : null, ddPct = bal ? ds.maxDD / bal * 100 : null;
  const heroLabel = dashMode === "$" ? "NET P&L · after fees" : dashMode === "R" ? "TOTAL R" : "RETURN";
  const heroCls = dashMode === "$" ? (ds.net < 0 ? "neg" : "") : dashMode === "R" ? (ds.totalR < 0 ? "neg" : "") : (retPct != null && retPct < 0 ? "neg" : "");
  const animatedScore = useAnimatedValue(es.score);

  // Equity curve: morphs in place from the previous series on range/mode/data
  // changes; draws in only on first mount. Canvas never remounts.
  useEffect(() => {
    const series = drawEquity(eqRef.current, list, dashRange === "1W" ? "1W" : "All",
      prevSeriesRef.current ? { morph: prevSeriesRef.current } : null, rm);
    if (series) prevSeriesRef.current = series;
  }, [list, dashRange, rm]);

  useEffect(() => {
    const onResize = () => {
      const series = drawEquity(eqRef.current, list, dashRange === "1W" ? "1W" : "All", { instant: true }, rm);
      if (series) prevSeriesRef.current = series;
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [list, dashRange, rm]);

  const metrics = [
    ["Gross P&L", ds.gross, "money", ds.gross >= 0 ? "" : "neg"],
    ["Fees", ds.fees, "fee", ds.fees ? "neg" : ""],
    ["Trades", ds.n, "int", ""],
    ["Trading days", ds.days, "int", ""],
    ["Best day", ds.bestDay, "money", ds.bestDay >= 0 ? "pos" : "neg"],
    ["Worst day", ds.worstDay, "money", ds.worstDay >= 0 ? "pos" : "neg"],
    ["Max drawdown", -ds.maxDD, "money", "neg"],
  ];
  const C = 427.3, arc = es.score / 100 * C;
  const statusCol = es.status === "Strong" ? "var(--mint)" : es.status === "Stable" ? "var(--gold)" : "var(--coral)";
  const ringCol = ds.wr >= 50 ? "#3ddc97" : "#ff5d6c";

  const heroValue = dashMode === "$"
    ? (settings.hide ? mny(ds.net) : <AnimatedNumber value={ds.net} fmt="money" />)
    : dashMode === "R"
      ? <AnimatedNumber value={ds.totalR} fmt="r" />
      : bal ? <AnimatedNumber value={retPct} fmt="ret" /> : "—";

  return (
    <>
      <div className="dashhead">
        <div><h1>{greeting()}{profileName ? `, ${String(profileName).trim().split(/\s+/)[0]}` : ""}</h1><span className="date">· {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}</span></div>
        <div className="dashctl">
          <span className="pillctl" id="rangePill">{fmtRangeDate(start)} – {fmtRangeDate(end, true)}</span>
          <span className="pillctl">BE threshold ±$<Input type="number" min="0" step="1" defaultValue={settings.be} aria-label="Break-even threshold"
            onBlur={e => onSettings({ ...settings, be: Math.max(0, +e.target.value || 0) })}
            onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }} /></span>
          <button className="btn2" onClick={onOpenCustomize}><SlidersHorizontal data-icon="inline-start" /> Customize</button>
          <button className="btn2 iconbtn" aria-label={settings.hide ? "Show amounts" : "Hide amounts"} title={settings.hide ? "Show amounts" : "Hide amounts"}
            onClick={() => onSettings({ ...settings, hide: !settings.hide })}>
            {settings.hide
              ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3l18 18" /><path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c7 0 11 7 11 7a17.6 17.6 0 0 1-2.9 3.5M6.6 6.9A16.9 16.9 0 0 0 1 12s4 7 11 7c1.5 0 2.9-.3 4.1-.8" /></svg>
              : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" /><circle cx="12" cy="12" r="3" /></svg>}
          </button>
          <button className="goldbtn" onClick={onAddTrade}>+ Add trade</button>
        </div>
      </div>

      {bal ? (
        <div className="balbanner">
          <div><b>Starting balance {mny(bal)}</b><p>Return <b className={retPct >= 0 ? "pos" : "neg"}>{FMT.ret(retPct)}</b> · Drawdown <b className="neg">-{ddPct.toFixed(2)}%</b> in the selected range.</p></div>
          <button className="goldbtn" onClick={onOpenBalance}>Edit balance</button>
        </div>
      ) : (
        <div className="balbanner">
          <div><b>Set your starting balance to see returns and drawdown</b><p>Return %, drawdown % and the equity curve are measured against it. Until it's set they're hidden rather than estimated.</p></div>
          <button className="goldbtn" onClick={onOpenBalance}>Set balance</button>
        </div>
      )}

      <div className="dashgrid">
        <div className="card heroCard anim-in" id="heroCard">
          <div className="herotop">
            <div className="eyebrow">{heroLabel}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <div className="range">{["$", "R", "%"].map(m => <button key={m} className={dashMode === m ? "on" : ""} onClick={() => setDashMode(m)}>{m}</button>)}</div>
              <div className="range">{["1W", "1M", "3M", "YTD", "ALL"].map(r => <button key={r} className={dashRange === r ? "on" : ""} onClick={() => setDashRange(r)}>{r}</button>)}</div>
            </div>
          </div>
          <div className={`heroVal mono ${heroCls}`} id="heroVal">{heroValue}</div>
          {dashMode === "%" && !bal && <button className="linkbtn" onClick={onOpenBalance}>Set balance to see return %</button>}
          <div className="metricstrip">
            {metrics.map(([label, val, fmt, cls]) => (
              <div className="metric" key={label}>
                <div className="ml">{label}</div>
                <div className={`mv ${cls}`}>
                  {fmt === "money" || fmt === "fee"
                    ? (settings.hide ? mny(val) : <AnimatedNumber value={val} fmt={fmt} />)
                    : <AnimatedNumber value={val} fmt={fmt} />}
                </div>
              </div>
            ))}
          </div>
          <canvas className="chart" id="eq" ref={eqRef} style={{ height: 300, marginTop: 8 }} />
        </div>

        {settings.sections.edge && (
          <div className="card edgeCard anim-in" id="edgeCard" style={{ "--d": ".06s" }}>
            <div className="eyebrow">EDGE SCORE{es.bars.some(b => b.val == null) ? " · partial" : ""}</div>
            <div className="gaugeWrap">
              <svg width="172" height="172" viewBox="0 0 180 180">
                <circle cx="90" cy="90" r="68" fill="none" stroke="#1c2224" strokeWidth="11" />
                <AnimatedRing pct={arc} total={C} r={68} cx={90} cy={90} stroke="#f2b63c" strokeWidth={11} />
                <text x="90" y="99" textAnchor="middle" fill="#e8ecec" fontSize="48" fontFamily="Inter">{Math.round(animatedScore)}</text>
                <text x="90" y="122" textAnchor="middle" fill="#7d8788" fontSize="12">/ 100</text>
              </svg>
              <div>
                <div className="edgeStatus" style={{ color: statusCol }}>{es.status}</div>
                <p className="mut" style={{ marginTop: 6, lineHeight: 1.45 }}>{es.msg}</p>
              </div>
            </div>
            {es.bars.map(b => (
              <div key={b.label}>
                <div className="edgebar">
                  <span>{b.label}{b.label === "Risk management" ? " *" : ""}</span>
                  <AnimatedBar pct={b.val == null ? 0 : b.val} />
                  <b className="mono" style={{ textAlign: "right" }}>{b.val == null ? "—" : b.val}</b>
                </div>
                {b.val == null && <div className="mut" style={{ fontSize: 12, margin: "-6px 0 8px 140px" }}>not measured</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {settings.sections.kpis && (
        <div className="kpis" id="kpiRow">
          <div className="card kpi anim-in" style={{ "--d": ".05s" }}>
            <div className="eyebrow">WIN RATE</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div className="kv2 mono"><AnimatedNumber value={ds.wr} fmt="pct" /></div>
                <div className="ks"><span className="pos">{ds.w}W</span> · <span className="neg">{ds.l}L</span> · {ds.beN}BE</div>
              </div>
              <svg width="64" height="64" viewBox="0 0 60 60">
                <circle cx="30" cy="30" r="24" fill="none" stroke="#1c2224" strokeWidth="6" />
                <AnimatedRing pct={ds.wr * 1.508} total={150.8} r={24} cx={30} cy={30} stroke={ringCol} strokeWidth={6} />
              </svg>
            </div>
            <div className="ks">BE excl.</div>
          </div>
          <div className="card kpi anim-in" style={{ "--d": ".1s" }}>
            <div className="eyebrow">AVG RRR</div>
            <div className="kv2 mono">{ds.rrr != null ? <AnimatedNumber value={ds.rrr} fmt="pf" /> : "—"}</div>
            <div className="ks">avg W <span className="pos">{mny(ds.avgW)}</span> · avg L <span className="neg">{mny(-ds.avgL)}</span></div>
            <div className="ks">R: +{ds.avgWR.toFixed(2)} / -{ds.avgLR.toFixed(2)}</div>
          </div>
          <div className="card kpi anim-in" style={{ "--d": ".15s" }}>
            <div className="eyebrow">PROFIT FACTOR</div>
            <div className="kv2 mono">{ds.pf >= 999 ? "∞" : <AnimatedNumber value={ds.pf} fmt="pf" />}</div>
            <div className="ks">{fmtCompact(ds.gw)} / {fmtCompact(ds.gl)}</div>
          </div>
          <div className="card kpi anim-in" style={{ "--d": ".2s" }}>
            <div className="eyebrow">EXPECTANCY</div>
            <div className={`kv2 mono ${ds.expectancy >= 0 ? "pos" : "neg"}`}>{settings.hide ? mny(ds.expectancy) : <AnimatedNumber value={ds.expectancy} fmt="money" />}</div>
            <div className="ks">per trade · {FMT.r(ds.avgR)}</div>
          </div>
          <div className="card kpi anim-in" style={{ "--d": ".25s" }}>
            <div className="eyebrow">AVG TRADE DURATION</div>
            <div className="kv2 mono">{fmtDur(ds.dur)}</div>
            <div className="ks">{ds.durN ? ds.durN + " timed trades" : "no entry and exit times"}</div>
          </div>
          <div className="card kpi anim-in" style={{ "--d": ".3s" }}>
            <div className="eyebrow">STREAK</div>
            <div className="kv2">
              <span className={ds.curKind === "red" ? "neg" : ds.curKind === "green" ? "pos" : ""}><AnimatedNumber value={ds.curStreak} fmt="int" /></span>{" "}
              <span style={{ fontSize: 16 }} className="mut">{ds.curKind === "flat" ? "flat days" : ds.curKind + " day" + (ds.curStreak === 1 ? "" : "s")}</span>
            </div>
            <div className="ks">best this range {ds.bestGreen} days</div>
          </div>
        </div>
      )}

      {(settings.sections.calendar || settings.sections.performance || settings.sections.recent) && (
        <div className="bottomgrid">
          {settings.sections.calendar && <CalendarCard db={db} settings={settings} cursor={calCursor} setCursor={setCalCursor} />}
          {settings.sections.performance && <PerfCard list={list} settings={settings} perfTab={perfTab} setPerfTab={setPerfTab} />}
          {settings.sections.recent && <RecentCard list={list} settings={settings} onOpenTrade={onOpenTrade} onViewAll={onViewAll} />}
        </div>
      )}
    </>
  );
}
