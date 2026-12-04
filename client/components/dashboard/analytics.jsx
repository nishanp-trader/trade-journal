import { Download } from "lucide-react";
import Input from "../ui/input.tsx";
import Select from "../ui/select.tsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { fmt$, INST, SETUPS, dashStats, grpRows, anFilter, anPrev, drawAnChart, dayKey, makeFormatters, downloadBlob } from "../../lib/logic.ts";
import { AnimatedBar, AnimatedRing, useReducedMotion } from "../ui/animation.tsx";

function BkTable({ title, rows, bk, sortDir, onSort }) {
  const sorted = rows.slice().sort((a, b) => (a.net - b.net) * sortDir);
  return (
    <div className="card"><b>{title}</b>
      <div style={{ overflow: "auto" }}>
        <table>
          <thead><tr><th>{title.replace("By ", "")}</th><th>Trades</th><th>Win%</th><th>Avg R</th><th>PF</th><th className="r" style={{ cursor: "pointer" }} onClick={() => onSort(bk)}>Net {sortDir === -1 ? "↓" : "↑"}</th></tr></thead>
          <tbody>
            {sorted.length ? sorted.map(r => (
              <tr key={r.k}><td>{r.k}</td><td>{r.n}</td><td>{r.wr.toFixed(0)}%</td><td className="mono">{r.avgR >= 0 ? "+" : ""}{r.avgR.toFixed(2)}R</td><td className="mono">{r.pf >= 999 ? "∞" : r.pf.toFixed(2)}</td><td className={`r mono ${r.net >= 0 ? "pos" : "neg"}`}>{fmt$(r.net)}</td></tr>
            )) : <tr><td colSpan="6" className="mut">No trades.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Histo({ title, buckets }) {
  const mx = Math.max(...buckets.map(b => b[1]), 1);
  return (
    <div className="card"><b>{title}</b>
      {buckets.map(([k, v]) => (
        <div className="rowb" style={{ margin: "7px 0" }} key={k}>
          <span className="mut" style={{ width: 86 }}>{k}</span>
          <AnimatedBar pct={v / mx * 100} style={{ flex: 1 }} />
          <span className="mono">{v}</span>
        </div>
      ))}
    </div>
  );
}

function AnCalendar({ list, settings, onOpenReview }) {
  const { fmtCompact } = makeFormatters(settings);
  const [anCal, setAnCal] = useState(null);
  const [anDay, setAnDay] = useState(null);
  const latest = list.length ? new Date(list[list.length - 1].close) : new Date();
  const cur = anCal || { y: latest.getFullYear(), m: latest.getMonth() };
  const { y, m } = cur;
  const first = new Date(y, m, 1), daysIn = new Date(y, m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const sums = {};
  list.forEach(t => { const d = new Date(t.close); if (d.getFullYear() === y && d.getMonth() === m) { const k = d.getDate(); sums[k] = (sums[k] || 0) + t.pnl; } });
  const total = Object.values(sums).reduce((a, b) => a + b, 0);
  const nav = delta => { const d = new Date(y, m + delta, 1); setAnCal({ y: d.getFullYear(), m: d.getMonth() }); };
  const dayTrades = anDay ? list.filter(t => dayKey(t.close) === anDay) : [];

  const cells = [];
  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Week"].forEach(d => cells.push(<div className="caldow" key={d}>{d}</div>));
  let week = 0;
  for (let i = 0; i < lead; i++) cells.push(<div className="calcell empty" key={`e${i}`} />);
  for (let d = 1; d <= daysIn; d++) {
    const v = sums[d]; if (v != null) week += v;
    const dk = dayKey(new Date(y, m, d));
    cells.push(
      <div className={`calcell ${v == null ? "" : v >= 0 ? "win" : "lose"} ${anDay === dk ? "selday" : ""}`} key={dk} data-day={dk} style={{ cursor: "pointer", "--d": `${Math.min(d * 0.012, 0.3)}s` }} onClick={() => setAnDay(anDay === dk ? null : dk)}>
        <div className="cd">{d}</div>
        {v != null && <div className={`cp ${v >= 0 ? "pos" : "neg"}`}>{fmtCompact(v)}</div>}
      </div>
    );
    if ((lead + d) % 7 === 0) { const w = week; cells.push(<div className="calcell weektot" key={`w${d}`}><div className={`cp ${w >= 0 ? "pos" : "neg"}`}>{fmtCompact(w)}</div></div>); week = 0; }
  }
  const rem = (lead + daysIn) % 7;
  if (rem) { for (let i = rem; i < 7; i++) cells.push(<div className="calcell empty" key={`r${i}`} />); const w = week; cells.push(<div className="calcell weektot" key="wr"><div className={`cp ${w >= 0 ? "pos" : "neg"}`}>{fmtCompact(w)}</div></div>); }

  return (
    <div className="card">
      <div className="rowb">
        <b>Calendar heatmap · {first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</b>
        <div className="range"><button onClick={() => nav(-1)}>‹</button><button onClick={() => nav(1)}>›</button></div>
      </div>
      <div className="calgrid" style={{ gridTemplateColumns: "repeat(8,1fr)" }} key={`${y}-${m}`}>{cells}</div>
      <div className="mut" style={{ marginTop: 8 }}>Month total <b className={`mono ${total >= 0 ? "pos" : "neg"}`}>{fmt$(total)}</b> · click a day to see its trades</div>
      {anDay && (
        <div style={{ marginTop: 10 }}>
          <b>{new Date(anDay).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</b>{" "}
          <span className="mut">· {dayTrades.length} trades · {fmt$(dayTrades.reduce((a, t) => a + t.pnl, 0))}</span>
          {dayTrades.length ? dayTrades.map(t => (
            <div className="recentrow" key={t.id} onClick={() => onOpenReview(t.id)}>
              <span>{t.instrument} · {t.direction} · {t.setup || "No setup"}</span>
              <b className={`mono ${t.pnl >= 0 ? "pos" : "neg"}`}>{fmt$(t.pnl)}</b>
            </div>
          )) : <p className="mut">No trades this day.</p>}
        </div>
      )}
    </div>
  );
}

export default function Analytics({ db, settings, onOpenReview, toast }) {
  const rm = useReducedMotion();
  const [f, setF] = useState({ range: "ALL", from: "", to: "", acc: "All", inst: "All", dir: "All", setup: "All" });
  const [sorts, setSorts] = useState({});
  const [tip, setTip] = useState(null);
  const eqRef = useRef(null), ddRef = useRef(null);
  const prevEqRef = useRef(null), prevDdRef = useRef(null);
  const ptsRef = useRef(null);

  const { list, start, end } = useMemo(() => anFilter(db, f), [db, f]);
  const ds = useMemo(() => dashStats(list, settings), [list, settings]);
  const prev = useMemo(() => anPrev(db, f, start, end, settings), [db, f, start, end, settings]);

  const byDay = useMemo(() => {
    const m = {}; list.forEach(t => { const k = dayKey(t.close); m[k] = (m[k] || 0) + t.pnl; });
    const days = Object.keys(m).sort();
    let run = 0; const cum = days.map(k => run += m[k]);
    let peak = -1e18; const dd = cum.map(v => { peak = Math.max(peak, v); return v - peak; });
    return { days, cum, dd, byDay: m };
  }, [list]);

  useEffect(() => {
    const geo = drawAnChart(eqRef.current, byDay.cum, byDay.days, "#f2b63c", "rgba(242,182,60,.16)", prevEqRef.current, rm);
    drawAnChart(ddRef.current, byDay.dd, byDay.days, "#ff5d6c", "rgba(255,93,108,.16)", prevDdRef.current, rm);
    prevEqRef.current = byDay.cum.slice(); prevDdRef.current = byDay.dd.slice();
    ptsRef.current = geo ? { ...geo, days: byDay.days, byDay: byDay.byDay, cum: byDay.cum } : null;
    if (eqRef.current && byDay.cum.length && geo) {
      const pk = byDay.cum.indexOf(Math.max(...byDay.cum)), tr = byDay.cum.indexOf(Math.min(...byDay.cum));
      const x2 = eqRef.current.getContext("2d");
      [[pk, "#f2b63c"], [tr, "#ff5d6c"]].forEach(([i, col]) => { x2.beginPath(); x2.arc(geo.X(i), geo.Y(byDay.cum[i]), 4, 0, 7); x2.fillStyle = col; x2.fill(); });
    }
  }, [byDay, rm]);

  const byDayRef = useRef(byDay);
  byDayRef.current = byDay;
  useEffect(() => {
    const onResize = () => {
      const b = byDayRef.current;
      const geo = drawAnChart(eqRef.current, b.cum, b.days, "#f2b63c", "rgba(242,182,60,.16)", null, true);
      drawAnChart(ddRef.current, b.dd, b.days, "#ff5d6c", "rgba(255,93,108,.16)", null, true);
      ptsRef.current = geo ? { ...geo, days: b.days, byDay: b.byDay, cum: b.cum } : null;
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const onEqMove = e => {
    const p = ptsRef.current; if (!p) return;
    const r = eqRef.current.getBoundingClientRect();
    let bi = 0, bd2 = 1e18;
    p.days.forEach((k, i) => { const d = Math.abs(p.X(i) - (e.clientX - r.left)); if (d < bd2) { bd2 = d; bi = i; } });
    setTip({ left: Math.min(r.width - 170, Math.max(4, p.X(bi) + 10)), day: p.days[bi], cum: p.cum[bi], dayPnl: p.byDay[p.days[bi]] });
  };

  const dlt = (cur, old, fmt) => prev ? <div className="ks">{cur - old >= 0 ? "▲" : "▼"} {fmt(Math.abs(cur - old))} vs previous period ({prev.n} trades)</div> : null;
  const bal = settings.balance;
  const ddPct = bal ? ds.maxDD / bal * 100 : null;
  let lw = 0, ll = 0, runW = 0, runL = 0;
  list.forEach(t => { if (t.pnl > 0) { runW++; runL = 0; } else if (t.pnl < 0) { runL++; runW = 0; } lw = Math.max(lw, runW); ll = Math.max(ll, runL); });
  const kpis = [
    ["Net P&L", fmt$(ds.net), ds.net >= 0 ? "pos" : "neg", prev ? dlt(ds.net, prev.net, v => fmt$(v)) : null],
    ["Win rate", ds.wr.toFixed(1) + "%", "", prev ? dlt(ds.wr, prev.wr, v => v.toFixed(1) + "%") : null],
    ["Profit factor", ds.pf >= 999 ? "∞" : ds.pf.toFixed(2), "", prev ? dlt(ds.pf, prev.pf, v => v.toFixed(2)) : null],
    ["Expectancy", fmt$(ds.expectancy), ds.expectancy >= 0 ? "pos" : "neg", <div className="ks">{ds.avgR >= 0 ? "+" : ""}{ds.avgR.toFixed(2)}R per trade</div>],
    ["Avg win", fmt$(ds.avgW), "pos", null],
    ["Avg loss", fmt$(-ds.avgL), "neg", null],
    ["Max drawdown", "-" + fmt$(ds.maxDD).replace("+", ""), "neg", ddPct != null ? <div className="ks">-{ddPct.toFixed(2)}% of balance</div> : <div className="ks">set balance for %</div>],
    ["Best day", fmt$(ds.bestDay), "pos", null],
    ["Worst day", fmt$(ds.worstDay), "neg", null],
    ["Trading days", ds.days, "", null],
    ["Win streak record", lw, "pos", null],
    ["Loss streak record", ll, "neg", null],
    ["Total R", (ds.totalR >= 0 ? "+" : "") + ds.totalR.toFixed(2) + "R", ds.totalR >= 0 ? "pos" : "neg", null],
  ];

  const bySetup = grpRows(list, t => t.setup || "No setup", settings);
  const byInst = grpRows(list, t => t.instrument, settings);
  const bySess = grpRows(list, t => { const h = new Date(t.close).getHours(); return h < 8 ? "Asia" : h < 16 ? "London" : "New York"; }, settings);
  const byWd = grpRows(list, t => new Date(t.close).toLocaleDateString("en-GB", { weekday: "long" }), settings);
  const byHour = grpRows(list, t => String(new Date(t.close).getHours()).padStart(2, "0") + ":00", settings);
  const byDir = grpRows(list, t => t.direction, settings);
  const byGrade = grpRows(list, t => t.grade, settings);
  const byAcc = grpRows(list, t => { const a = db.accounts.find(x => x.id === t.accountId); return a ? a.name : "Unlinked"; }, settings);

  const bestS = bySetup.slice().sort((a, b) => b.net - a.net)[0], worstS = bySetup.slice().sort((a, b) => a.net - b.net)[0];
  const bestSess = bySess.slice().sort((a, b) => b.net - a.net)[0], bestWd = byWd.slice().sort((a, b) => b.net - a.net)[0];
  const mistMap = {}; list.forEach(t => (t.mistakes || []).forEach(m => { (mistMap[m] = mistMap[m] || []).push(t); }));
  const mistRows = Object.entries(mistMap).map(([k, ts]) => { const s = dashStats(ts, settings); return { k, n: ts.length, net: s.net, avgR: s.avgR, wr: s.wr }; }).sort((a, b) => a.net - b.net);
  const leak = mistRows[0];
  const lng = byDir.find(r => r.k === "Long"), sht = byDir.find(r => r.k === "Short");
  const gAB = grpRows(list, t => ["A", "B"].includes(t.grade) ? "A/B" : "C/D/F", settings);
  const g1 = gAB.find(r => r.k === "A/B"), g2 = gAB.find(r => r.k === "C/D/F");

  const ins = (title, r) => r ? (
    <div className="card"><div className="eyebrow">{title}</div><div style={{ fontSize: 18, fontWeight: 700, margin: "8px 0 4px" }}>{r.k}</div><div className="mut">{r.n} trades · {r.wr.toFixed(0)}% win · <b className={r.net >= 0 ? "pos" : "neg"}>{fmt$(r.net)}</b> · {r.avgR >= 0 ? "+" : ""}{r.avgR.toFixed(2)}R avg</div></div>
  ) : (
    <div className="card"><div className="eyebrow">{title}</div><p className="mut" style={{ marginTop: 8 }}>Not enough data.</p></div>
  );

  const rb = [["<-1R", t => t.r < -1], ["-1..0R", t => t.r >= -1 && t.r < 0], ["0..1R", t => t.r >= 0 && t.r < 1], ["1..2R", t => t.r >= 1 && t.r < 2], [">2R", t => t.r >= 2]].map(([k, fn]) => [k, list.filter(fn).length]);
  const pb = [["<-$500", t => t.pnl < -500], ["-$500..0", t => t.pnl >= -500 && t.pnl < 0], ["$0..500", t => t.pnl >= 0 && t.pnl < 500], ["$500..1500", t => t.pnl >= 500 && t.pnl < 1500], [">$1500", t => t.pnl >= 1500]].map(([k, fn]) => [k, list.filter(fn).length]);
  const streaks = { w: {}, l: {} }; let cw = 0, cl = 0;
  const flush = () => { if (cw) streaks.w[cw] = (streaks.w[cw] || 0) + 1; if (cl) streaks.l[cl] = (streaks.l[cl] || 0) + 1; cw = 0; cl = 0; };
  list.forEach(t => { if (t.pnl > 0) { if (cl) flush(); cw++; } else if (t.pnl < 0) { if (cw) flush(); cl++; } }); flush();
  const streakRows = [...new Set([...Object.keys(streaks.w), ...Object.keys(streaks.l)].map(Number))].sort((a, b) => a - b).map(n => [n + " in a row", (streaks.w[n] || 0) + (streaks.l[n] || 0)]);

  const mistTrades = list.filter(t => (t.mistakes || []).length), cleanTrades = list.filter(t => !(t.mistakes || []).length);
  const mst = dashStats(mistTrades, settings), cst = dashStats(cleanTrades, settings);
  const reviewed = list.filter(t => t.reviewed);
  const rated = reviewed.filter(t => t.rating);
  const avgRating = rated.length ? rated.reduce((a, t) => a + t.rating, 0) / rated.length : null;
  const bandRows = grpRows(rated, t => t.rating >= 4 ? "4–5" : t.rating === 3 ? "3" : "1–2", settings);
  const tagMap = {}; reviewed.forEach(t => (t.reviewTags || []).forEach(g => { (tagMap[g] = tagMap[g] || []).push(t); }));
  const tagRows = Object.entries(tagMap).map(([k, ts]) => { const s = dashStats(ts, settings); return { k, n: ts.length, net: s.net, avgR: s.avgR, wr: s.wr }; }).sort((a, b) => a.net - b.net);
  const months = {}; list.forEach(t => { const k = new Date(t.close).toLocaleDateString("en-GB", { month: "short", year: "numeric" }); (months[k] = months[k] || []).push(t); });
  const monthRows = Object.entries(months).map(([k, ts]) => { const s = dashStats(ts, settings); return { k, s }; });
  const wPct = ds.n ? ds.w / ds.n * 100 : 0, bePct = ds.n ? ds.beN / ds.n * 100 : 0;

  const exportCsv = () => {
    const q = v => `"${String(v).replace(/"/g, '""')}"`;
    let csv = "Metric,Value\n" + [["Net P&L", ds.net], ["Win rate %", ds.wr.toFixed(1)], ["Profit factor", ds.pf >= 999 ? "inf" : ds.pf.toFixed(2)], ["Expectancy", ds.expectancy], ["Trades", ds.n], ["Wins", ds.w], ["Losses", ds.l], ["Max drawdown", -ds.maxDD], ["Total R", ds.totalR.toFixed(2)]].map(r => r.map(q).join(",")).join("\n");
    const addBk = (title, rows) => { csv += `\n\n${title}\nGroup,Trades,Win%,Avg R,PF,Net\n` + rows.map(r => [r.k, r.n, r.wr.toFixed(1), r.avgR.toFixed(2), r.pf >= 999 ? "inf" : r.pf.toFixed(2), r.net.toFixed(2)].map(q).join(",")).join("\n"); };
    addBk("By setup", grpRows(list, t => t.setup || "No setup", settings));
    addBk("By instrument", grpRows(list, t => t.instrument, settings));
    addBk("By session", grpRows(list, t => { const h = new Date(t.close).getHours(); return h < 8 ? "Asia" : h < 16 ? "London" : "New York"; }, settings));
    addBk("By direction", grpRows(list, t => t.direction, settings));
    addBk("By grade", grpRows(list, t => t.grade, settings));
    downloadBlob(new Blob([csv], { type: "text/csv" }), "trade-journal-analytics.csv");
    toast("Analytics CSV downloaded");
  };

  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  const onSort = bk => setSorts(s => ({ ...s, [bk]: (s[bk] || -1) * -1 }));

  return (
    <>
      <div className="rowb">
        <div><h1>Analytics</h1><div className="sub" style={{ marginBottom: 0 }}>Patterns, costs and consistency.</div></div>
        <button className="btn2" onClick={exportCsv}><Download data-icon="inline-start" /> Export CSV</button>
      </div>
      <div className="trbar">
        <div className="range">{["1W", "1M", "3M", "YTD", "ALL", "Custom"].map(r => <button key={r} className={f.range === r ? "on" : ""} onClick={() => set("range", r)}>{r}</button>)}</div>
        {f.range === "Custom" && <>
          <Input type="date" value={f.from} style={{ width: "auto" }} onChange={e => set("from", e.target.value)} />
          <Input type="date" value={f.to} style={{ width: "auto" }} onChange={e => set("to", e.target.value)} />
        </>}
        <Select value={f.acc} onChange={e => set("acc", e.target.value)}><option>All</option><option>Unlinked</option>{db.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
        <Select value={f.inst} onChange={e => set("inst", e.target.value)}><option>All</option>{Object.keys(INST).map(i => <option key={i}>{i}</option>)}</Select>
        <Select value={f.dir} onChange={e => set("dir", e.target.value)}>{["All", "Long", "Short"].map(d => <option key={d}>{d}</option>)}</Select>
        <Select value={f.setup} onChange={e => set("setup", e.target.value)}><option>All</option>{SETUPS.map(s => <option key={s}>{s}</option>)}<option>No setup</option></Select>
        <span className="mut">{ds.n} trades in view</span>
      </div>

      <div className="kpis" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
        {kpis.map(k => (
          <div className="card kpi" key={k[0]}>
            <div className="eyebrow">{k[0].toUpperCase()}</div>
            <div className={`kv2 mono ${k[2]}`} style={{ fontSize: 24 }}>{k[1]}</div>
            {k[3]}
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 12, position: "relative" }}>
        <b>Equity curve</b> <span className="mut">· peak and trough marked</span>
        <canvas className="chart" ref={eqRef} style={{ height: 260 }} onMouseMove={onEqMove} onMouseLeave={() => setTip(null)} />
        {tip && (
          <div className="antip" style={{ display: "block", left: tip.left }}>
            {new Date(tip.day).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}<br />
            Cumulative <b>{fmt$(tip.cum)}</b><br />
            Day <b className={tip.dayPnl >= 0 ? "pos" : "neg"}>{fmt$(tip.dayPnl)}</b>
          </div>
        )}
        <b style={{ display: "block", marginTop: 10 }}>Drawdown</b>
        <canvas className="chart" ref={ddRef} style={{ height: 110 }} />
      </div>

      <div className="grid3" style={{ marginTop: 12 }}>
        {ins("BEST SETUP", bestS)}{ins("WORST SETUP", worstS)}{ins("BEST SESSION", bestSess)}{ins("BEST WEEKDAY", bestWd)}
        <div className="card"><div className="eyebrow">BIGGEST LEAK</div>
          {leak ? <><div style={{ fontSize: 18, fontWeight: 700, margin: "8px 0 4px" }}>{leak.k}</div><div className="mut">{leak.n} trades · <b className={leak.net >= 0 ? "pos" : "neg"}>{fmt$(leak.net)}</b> · {leak.avgR >= 0 ? "+" : ""}{leak.avgR.toFixed(2)}R avg</div></> : <p className="mut" style={{ marginTop: 8 }}>No mistakes recorded in this view.</p>}
        </div>
        <div className="card"><div className="eyebrow">LONG VS SHORT</div>
          <div className="mut" style={{ marginTop: 8, lineHeight: 1.7 }}>Long: <b className={lng && lng.net >= 0 ? "pos" : "neg"}>{lng ? fmt$(lng.net) : "—"}</b> ({lng ? lng.n : 0} trades)<br />Short: <b className={sht && sht.net >= 0 ? "pos" : "neg"}>{sht ? fmt$(sht.net) : "—"}</b> ({sht ? sht.n : 0} trades)</div>
        </div>
        <div className="card"><div className="eyebrow">GRADE GAP</div>
          <div className="mut" style={{ marginTop: 8, lineHeight: 1.7 }}>A/B grades: <b className={g1 && g1.net >= 0 ? "pos" : "neg"}>{g1 ? fmt$(g1.net) : "—"}</b> ({g1 ? g1.n : 0})<br />C/D/F grades: <b className={g2 && g2.net >= 0 ? "pos" : "neg"}>{g2 ? fmt$(g2.net) : "—"}</b> ({g2 ? g2.n : 0})</div>
        </div>
      </div>

      <div className="grid3" style={{ marginTop: 12 }}>
        <BkTable title="By setup" rows={bySetup} bk="setup" sortDir={sorts.setup || -1} onSort={onSort} />
        <BkTable title="By instrument" rows={byInst} bk="inst" sortDir={sorts.inst || -1} onSort={onSort} />
        <BkTable title="By session" rows={bySess} bk="sess" sortDir={sorts.sess || -1} onSort={onSort} />
      </div>
      <div className="grid3" style={{ marginTop: 12 }}>
        <BkTable title="By weekday" rows={byWd} bk="wd" sortDir={sorts.wd || -1} onSort={onSort} />
        <BkTable title="By hour" rows={byHour} bk="hour" sortDir={sorts.hour || -1} onSort={onSort} />
        <BkTable title="By direction" rows={byDir} bk="dir" sortDir={sorts.dir || -1} onSort={onSort} />
      </div>
      <div className="grid2" style={{ marginTop: 12 }}>
        <BkTable title="By grade" rows={byGrade} bk="grade" sortDir={sorts.grade || -1} onSort={onSort} />
        <BkTable title="By account" rows={byAcc} bk="acc" sortDir={sorts.acc || -1} onSort={onSort} />
      </div>

      <div className="grid3" style={{ marginTop: 12 }}>
        <Histo title="R histogram" buckets={rb} />
        <Histo title="P&L histogram" buckets={pb} />
        <div className="card"><b>Win / loss / breakeven</b>
          <div style={{ display: "flex", gap: 16, alignItems: "center", marginTop: 10 }}>
            <svg width="110" height="110" viewBox="0 0 42 42">
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#ff5d6c" strokeWidth="6" />
              <AnimatedRing pct={wPct} total={100 - wPct} r={15.9} cx={21} cy={21} stroke="#3ddc97" strokeWidth={6} className="donutfg" />
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#f0b454" strokeWidth="6" strokeDasharray={`${bePct} ${100 - bePct}`} strokeDashoffset={-wPct} transform="rotate(-90 21 21)" />
            </svg>
            <div>
              <div className="pos">Wins {ds.w}</div>
              <div className="neg">Losses {ds.l}</div>
              <div style={{ color: "var(--amb)" }}>Breakeven {ds.beN}</div>
              <div className="mut">BE threshold ±${settings.be}</div>
            </div>
          </div>
          <b style={{ display: "block", marginTop: 14 }}>Streak lengths</b>
          {streakRows.length ? streakRows.map(([k, v]) => (
            <div className="rowb" style={{ margin: "5px 0" }} key={k}><span className="mut">{k}</span><span className="mono">{v}×</span></div>
          )) : <p className="mut">No streaks yet.</p>}
        </div>
      </div>

      <div style={{ marginTop: 12 }}><AnCalendar list={list} settings={settings} onOpenReview={onOpenReview} /></div>

      <div className="grid2" style={{ marginTop: 12 }}>
        <div className="card"><b>Cost of mistakes</b>
          <div className="kv"><span>Mistake trades</span><b>{mst.n} · {fmt$(mst.net)} · {mst.avgR >= 0 ? "+" : ""}{mst.avgR.toFixed(2)}R avg</b></div>
          <div className="kv"><span>Clean trades</span><b>{cst.n} · {fmt$(cst.net)} · {cst.avgR >= 0 ? "+" : ""}{cst.avgR.toFixed(2)}R avg</b></div>
          <div className="kv"><span>Net without mistake trades</span><b>{fmt$(cst.net)} (actual {fmt$(ds.net)})</b></div>
          {mistRows.length ? (
            <table><thead><tr><th>Mistake</th><th>Trades</th><th>Win%</th><th>Avg R</th><th className="r">Net</th></tr></thead>
              <tbody>{mistRows.map(r => <tr key={r.k}><td>{r.k}</td><td>{r.n}</td><td>{r.wr.toFixed(0)}%</td><td className="mono">{r.avgR >= 0 ? "+" : ""}{r.avgR.toFixed(2)}R</td><td className={`r mono ${r.net >= 0 ? "pos" : "neg"}`}>{fmt$(r.net)}</td></tr>)}</tbody></table>
          ) : <p className="mut" style={{ marginTop: 8 }}>No mistakes recorded in this view.</p>}
        </div>
        <div className="card"><b>Review &amp; execution</b>
          {reviewed.length ? <>
            <div className="kv"><span>Reviewed</span><b>{reviewed.length} of {ds.n} ({ds.n ? (reviewed.length / ds.n * 100).toFixed(0) : 0}%)</b></div>
            <div className="kv"><span>Avg execution rating</span><b>{avgRating != null ? avgRating.toFixed(1) + " / 5" : "—"}</b></div>
            {bandRows.length > 0 && (
              <table><thead><tr><th>Rating band</th><th>Trades</th><th>Win%</th><th>Avg R</th><th className="r">Net</th></tr></thead>
                <tbody>{bandRows.map(r => <tr key={r.k}><td>{r.k}</td><td>{r.n}</td><td>{r.wr.toFixed(0)}%</td><td className="mono">{r.avgR >= 0 ? "+" : ""}{r.avgR.toFixed(2)}R</td><td className={`r mono ${r.net >= 0 ? "pos" : "neg"}`}>{fmt$(r.net)}</td></tr>)}</tbody></table>
            )}
            {tagRows.length > 0 && <>
              <table><thead><tr><th>Mistake tag</th><th>Trades</th><th>Win%</th><th>Avg R</th><th className="r">Net</th></tr></thead>
                <tbody>{tagRows.map(r => <tr key={r.k}><td>{r.k}</td><td>{r.n}</td><td>{r.wr.toFixed(0)}%</td><td className="mono">{r.avgR >= 0 ? "+" : ""}{r.avgR.toFixed(2)}R</td><td className={`r mono ${r.net >= 0 ? "pos" : "neg"}`}>{fmt$(r.net)}</td></tr>)}</tbody></table>
              <p className="mut" style={{ fontSize: 12, marginTop: 6 }}>A trade can carry several tags, so tag rows overlap.</p>
            </>}
          </> : <p className="mut" style={{ marginTop: 8 }}>Not measured yet — review trades in the Trades section to see execution stats here.</p>}
        </div>
      </div>

      <div className="card" style={{ marginTop: 12 }}><b>Monthly summary</b>
        <div style={{ overflow: "auto" }}>
          <table>
            <thead><tr><th>Month</th><th>Trades</th><th>Win%</th><th>Net</th><th>PF</th><th>Best day</th><th>Worst day</th></tr></thead>
            <tbody>
              {monthRows.length ? monthRows.map(({ k, s }) => (
                <tr key={k}><td>{k}</td><td>{s.n}</td><td>{s.wr.toFixed(0)}%</td><td className={`mono ${s.net >= 0 ? "pos" : "neg"}`}>{fmt$(s.net)}</td><td className="mono">{s.pf >= 999 ? "∞" : s.pf.toFixed(2)}</td><td className="mono pos">{fmt$(s.bestDay)}</td><td className="mono neg">{fmt$(s.worstDay)}</td></tr>
              )) : <tr><td colSpan="7" className="mut">No trades.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
