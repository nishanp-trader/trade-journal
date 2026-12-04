import { useMemo, useState } from "react";
import { fmt$, accStats, calc } from "../../lib/logic.ts";
import { AnimatedBar } from "../ui/animation.tsx";

const money = v => fmt$(v).replace("+", "");
const pct = (v, d = 1) => `${v.toFixed(d)}%`;

function EquityChart({ account, s }) {
  const sorted = s.ts.slice().sort((x, y) => new Date(x.close) - new Date(y.close));
  let run = account.size;
  const vals = [account.size, ...sorted.map(t => run += (t.pnl ?? calc(t).pnl))];
  const targetBal = s.target ? account.size + s.target : null;
  const all = [...vals, s.floor, ...(targetBal ? [targetBal] : [])];
  const min = Math.min(...all), max = Math.max(...all), pad = (max - min || account.size * 0.05) * 0.12;
  const lo = min - pad, hi = max + pad, W = 720, H = 260;
  const X = i => 18 + i / Math.max(1, vals.length - 1) * (W - 36);
  const Y = v => 18 + (hi - v) / (hi - lo || 1) * (H - 44);
  const line = vals.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${X(vals.length - 1).toFixed(1)} ${H - 18} L${X(0).toFixed(1)} ${H - 18} Z`;
  return (
    <svg className="propchart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Account equity curve">
      <defs><linearGradient id="propFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgba(61,220,151,.28)" /><stop offset="100%" stopColor="rgba(61,220,151,0)" /></linearGradient></defs>
      {[0.25, 0.5, 0.75].map(f => <line key={f} x1="18" x2={W - 18} y1={H * f} y2={H * f} className="gridline" />)}
      <path d={area} fill="url(#propFill)" />
      <line x1="18" x2={W - 18} y1={Y(s.floor)} y2={Y(s.floor)} className="floorline" />
      <text x="22" y={Y(s.floor) - 6} className="chartlab red">Floor {money(s.floor)}</text>
      {targetBal && <><line x1="18" x2={W - 18} y1={Y(targetBal)} y2={Y(targetBal)} className="targetline" /><text x="22" y={Y(targetBal) - 6} className="chartlab gold">Target {money(targetBal)}</text></>}
      <path d={line} className="equityline" />
      <circle cx={X(vals.length - 1)} cy={Y(vals[vals.length - 1])} r="5" className="equitydot" />
      <text x={W - 24} y={Math.max(16, Y(vals[vals.length - 1]) - 10)} textAnchor="end" className="chartlab">{money(s.bal)}</text>
    </svg>
  );
}

function Ring({ label, value, sub, danger }) {
  const r = 34, c = 2 * Math.PI * r, off = c * (1 - Math.min(100, Math.max(0, value)) / 100);
  return <div className="glance"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r={r} className="ringbg" /><circle cx="42" cy="42" r={r} className={`ringfg ${danger ? "danger" : ""}`} strokeDasharray={c} strokeDashoffset={off} /></svg><b>{value.toFixed(0)}%</b><span>{label}</span><small>{sub}</small></div>;
}

function groupBars(rows) {
  const map = {};
  rows.forEach(([k, v]) => { map[k] = (map[k] || 0) + v; });
  return Object.entries(map).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6);
}

export default function Prop({ db, onAddAccount, onOpenAccount, onEditAccount, onDeleteAccount }) {
  const S = useMemo(() => db.accounts.map(a => {
    const s = accStats(db, a);
    const tpct = s.target ? Math.max(0, Math.min(100, s.profit / s.target * 100)) : 0;
    const dpct = Math.min(100, Math.abs(Math.min(0, s.today)) / s.dailyLim * 100);
    const maxUsed = a.type === "Trailing" ? Math.max(0, (s.peak - s.bal)) / (a.size * a.maxPct / 100) * 100 : Math.max(0, -s.profit) / (a.size * a.maxPct / 100) * 100;
    const days = new Set(s.ts.map(t => new Date(t.close).toDateString())).size;
    const warn = s.status === "Active" && dpct >= 70;
    return { a, s, tpct, dpct, maxUsed, days, warn };
  }), [db]);
  const [selId, setSelId] = useState(null);
  const sel = S.find(o => o.a.id === selId) || S.slice().sort((x, y) => y.tpct - x.tpct)[0] || S[0];
  const totBal = S.reduce((x, o) => x + o.s.bal, 0), totProfit = S.reduce((x, o) => x + o.s.profit, 0);
  const att = S.filter(o => o.warn || o.s.status === "Breached");

  if (!sel) return (<><div className="rowb"><div><h1>Prop firm analytics</h1><div className="sub" style={{ marginBottom: 0 }}>Add a prop account to unlock full-page analytics.</div></div><button className="btn" onClick={onAddAccount}>+ Add account</button></div><p className="mut">No accounts yet.</p></>);

  const { a, s, tpct, dpct, maxUsed, days } = sel;
  const trades = s.ts.map(t => ({ ...t, pnl: t.pnl ?? calc(t).pnl, r: t.r ?? calc(t).r })).sort((x, y) => new Date(y.close) - new Date(x.close));
  const wins = trades.filter(t => t.pnl > 0), losses = trades.filter(t => t.pnl < 0);
  const gw = wins.reduce((x, t) => x + t.pnl, 0), gl = -losses.reduce((x, t) => x + t.pnl, 0);
  const wr = trades.length ? wins.length / trades.length * 100 : 0;
  const pf = gl ? gw / gl : 0;
  const avgR = trades.length ? trades.reduce((x, t) => x + t.r, 0) / trades.length : 0;
  const avgDay = days ? s.profit / days : 0;
  const toTarget = s.target ? Math.max(0, s.target - s.profit) : 0;
  const daysToTarget = s.target && avgDay > 0 ? Math.ceil(toTarget / avgDay) : null;
  const avgLoss = losses.length ? gl / losses.length : 0;
  const lossStreakRoom = avgLoss > 0 ? Math.floor(s.buffer / avgLoss) : null;
  const dailyLeft = Math.max(0, s.dailyLim + Math.min(0, s.today));
  const dangerRoom = Math.max(0, s.buffer - a.size * a.maxPct / 100 * 0.2);
  const suggestedRisk = Math.max(0, Math.min(a.size * 0.005, s.buffer / 20, dailyLeft / 3 || a.size * 0.005));
  const tradesToTarget = s.target && avgDay > 0 ? Math.ceil(toTarget / Math.max(1, avgDay)) : null;
  const coachSteps = s.target ? [
    `Gain ${money(toTarget)} more to reach the target.`,
    `Risk ${money(suggestedRisk)} or less per trade.`,
    `Stop for the day before losing ${money(dailyLeft)} more.`,
    `Protect the ${money(s.buffer)} buffer above the floor.`,
    daysToTarget ? `At your current pace: about ${daysToTarget} trading days to target.` : "Build one clean green day at a time."
  ] : [
    "Protect the funded account first.",
    `Risk ${money(suggestedRisk)} or less per trade.`,
    `Stop for the day before losing ${money(dailyLeft)} more.`,
    `Keep the ${money(s.buffer)} buffer above the floor intact.`,
    "Grow slowly — no target pressure on a funded account."
  ];
  const bySetup = groupBars(trades.map(t => [t.setup || "No setup", t.pnl]));
  const bySession = groupBars(trades.map(t => { const h = new Date(t.close).getUTCHours(); return [h < 7 ? "Asia" : h < 13 ? "London" : "New York", t.pnl]; }));
  const byDayMap = {}; trades.forEach(t => { const k = new Date(t.close).toDateString(); byDayMap[k] = (byDayMap[k] || 0) + t.pnl; });
  const byDay = Object.entries(byDayMap).sort((x, y) => new Date(x[0]) - new Date(y[0])).slice(-14);
  const maxDay = Math.max(1, ...byDay.map(([, v]) => Math.abs(v)));
  const riskCls = v => v >= 80 ? "bad" : v >= 50 ? "warn" : "";
  const statusPill = s.status === "Passed" ? <span className="pill g">Passed</span> : s.status === "Breached" ? <span className="pill r">Breached</span> : a.targetPct ? <span className="pill prog">In progress</span> : <span className="pill g">Funded</span>;
  let cons = null;
  if (a.consistency) {
    const best = Math.max(0, ...Object.values(byDayMap));
    const share = s.profit > 0 ? best / s.profit * 100 : 0;
    cons = { share, ok: share <= a.consistency };
  }

  return (
    <div className="propfull">
      <div className="rowb">
        <div><h1>Prop firm analytics</h1><div className="sub" style={{ marginBottom: 0 }}>Full-page account health, rules, forecast and performance.</div></div>
        <button className="btn" onClick={onAddAccount}>+ Add account</button>
      </div>

      <div className="propsum">
        <div className="psum"><div className="lab">TOTAL BALANCE</div><div className="v">{money(totBal)}</div><div className="mut">{S.length} accounts</div></div>
        <div className="psum"><div className="lab">TOTAL PROFIT</div><div className={`v ${totProfit >= 0 ? "pos" : "neg"}`}>{fmt$(totProfit)}</div><div className="mut">across all accounts</div></div>
        <div className="psum"><div className="lab">NEEDS ATTENTION</div><div className={`v ${att.length ? "neg" : "pos"}`}>{att.length ? att.map(o => o.a.name).join(", ") : "None"}</div><div className="mut">{att.length ? "warning or breached" : "all accounts healthy"}</div></div>
        <div className="psum"><div className="lab">SELECTED</div><div className="v">{a.name}</div><div className="mut">{a.firm} · {a.type} drawdown</div></div>
      </div>

      <div className="proptabs">{S.map(o => <button key={o.a.id} className={o.a.id === a.id ? "on" : ""} onClick={() => setSelId(o.a.id)}>{o.a.name}<span>{fmt$(o.s.profit)}</span></button>)}</div>

      <section className="card propanalytics">
        <div className="rowb"><div><b style={{ fontSize: 20 }}>{a.name}</b><div className="mut" style={{ marginTop: 4 }}>{a.firm} · ${a.size.toLocaleString()} · {a.type} drawdown · started {a.start || "—"}</div></div>{statusPill}</div>
        <EquityChart account={a} s={s} />
        <h3 style={{ marginTop: 18 }}>At a glance</h3>
        <div className="glances">
          <Ring label={s.target ? "Target progress" : "Funded stage"} value={s.target ? tpct : 100} sub={s.target ? `${money(toTarget)} to gain` : "No target (funded)"} />
          <Ring label="Drawdown used" value={maxUsed} sub={`${money(s.buffer)} buffer`} danger={maxUsed >= 80} />
          <Ring label="Daily loss used" value={dpct} sub={`${money(dailyLeft)} left today`} danger={dpct >= 80} />
          <div className="glance bufferbox"><b>{money(s.buffer)}</b><span>Buffer intact</span><div className="buffermeter"><i style={{ width: `${Math.min(100, s.buffer / Math.max(1, a.size * a.maxPct / 100) * 100)}%` }} /></div><small>Floor {money(s.floor)}</small></div>
        </div>
        <div className="coach">
          <div className="rowb"><h3 style={{ margin: 0 }}>Prop Coach</h3><span className="pill g">Free</span></div>
          <div className="coachreminders">
            <div>{s.target ? <>You have <b>{money(toTarget)}</b> to gain</> : <>Funded — protect the account</>}</div>
            <div>You can lose <b>{money(s.buffer)}</b> before the floor · <b>{money(dangerRoom)}</b> before danger</div>
            <div>You can lose <b>{money(dailyLeft)}</b> today</div>
            <div>Risk <b>{money(suggestedRisk)}</b> or less per trade</div>
          </div>
          <ol className="coachsteps">{coachSteps.map(step => <li key={step}>{step}</li>)}</ol>
          <div className="forecast">
            <div><span>Daily loss remaining</span><b>{money(dailyLeft)}</b></div>
            <div><span>Suggested max risk</span><b>{money(suggestedRisk)}</b></div>
            <div><span>Days to target</span><b>{daysToTarget ? `${daysToTarget} trading days` : "—"}</b></div>
            <div><span>Loss-streak room</span><b>{lossStreakRoom !== null ? `${lossStreakRoom} avg losses` : "—"}</b></div>
          </div>
        </div>
        <div className="propkpis">
          <div><span>Trades</span><b>{trades.length}</b><small>{days} trading days</small></div>
          <div><span>Win rate</span><b>{pct(wr)}</b><small>{wins.length}W · {losses.length}L</small></div>
          <div><span>Profit factor</span><b>{pf.toFixed(2)}</b><small>gross win / loss</small></div>
          <div><span>Expectancy</span><b className={trades.length && s.profit / trades.length >= 0 ? "pos" : "neg"}>{trades.length ? fmt$(s.profit / trades.length) : "—"}</b><small>average per trade</small></div>
          <div><span>Avg R</span><b>{avgR.toFixed(2)}R</b><small>per trade</small></div>
          <div><span>Avg win</span><b className="pos">{wins.length ? fmt$(gw / wins.length) : "—"}</b><small>winning trades</small></div>
          <div><span>Avg loss</span><b className="neg">{losses.length ? fmt$(-avgLoss) : "—"}</b><small>losing trades</small></div>
          <div><span>Max drawdown</span><b className="neg">{money(Math.max(0, s.peak - s.bal))}</b><small>on this account curve</small></div>
        </div>
        <div className="propgrid2">
          <div>
            <h3>Rule health</h3>
            <div className="prow"><span>{s.target ? `Profit target (${money(s.target)})` : "Profit target"}</span><b>{s.target ? pct(tpct) : "Funded — no target"}</b></div><AnimatedBar pct={s.target ? tpct : 100} barClass="bar2" />
            <div className="prow"><span>Daily loss used</span><b>{pct(dpct)} of {money(s.dailyLim)}</b></div><AnimatedBar pct={dpct} barClass="bar2" fillClass={riskCls(dpct)} tick />
            <div className="prow"><span>Max drawdown used</span><b>{pct(maxUsed)} of {money(a.size * a.maxPct / 100)}</b></div><AnimatedBar pct={Math.min(100, maxUsed)} barClass="bar2" fillClass={riskCls(maxUsed)} tick />
            <div className="prow"><span>Trading days</span><b>{days} / 5 days</b></div><div className="daydots">{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < Math.min(5, days) ? "on" : ""} />)}</div>
            {cons && <div className="prow"><span>Consistency ({a.consistency}% max day)</span><b className={cons.ok ? "pos" : "neg"}>{cons.ok ? "✓" : "✗"} Best day {pct(cons.share, 0)}</b></div>}
          </div>
          <div>
            <h3>Forecast</h3>
            <div className="forecast">
              <div><span>To target</span><b>{s.target ? money(toTarget) : "—"}</b></div>
              <div><span>Est. days to target</span><b>{daysToTarget ? `${daysToTarget} trading days` : "—"}</b></div>
              <div><span>Loss-streak room</span><b>{lossStreakRoom !== null ? `${lossStreakRoom} avg losses` : "—"}</b></div>
              <div><span>Net after fees</span><b className={s.netAfter >= 0 ? "pos" : "neg"}>{fmt$(s.netAfter)}</b></div>
            </div>
            <p className="mut" style={{ fontSize: 13, lineHeight: 1.6 }}>Forecast uses this account’s average daily profit and average loss. It is a planning guide, not a promise — protect the buffer first.</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              <button className="btn2" onClick={() => onOpenAccount(a.id)}>Open overview</button>
              <button className="btn2" onClick={() => onEditAccount(a)}>Edit account</button>
              <button className="btn2 danger" onClick={() => onDeleteAccount(a)}>Delete</button>
            </div>
          </div>
        </div>
      </section>

      <section className="propcols">
        <div className="card"><h3>Performance by setup</h3>{bySetup.length ? bySetup.map(([k, v]) => <div className="breakrow" key={k}><span>{k}</span><i><em className={v >= 0 ? "" : "negbar"} style={{ width: `${Math.min(100, Math.abs(v) / Math.max(1, ...bySetup.map(([, x]) => Math.abs(x))) * 100)}%` }} /></i><b className={v >= 0 ? "pos" : "neg"}>{fmt$(v)}</b></div>) : <p className="mut">No linked trades yet.</p>}</div>
        <div className="card"><h3>Performance by session</h3>{bySession.length ? bySession.map(([k, v]) => <div className="breakrow" key={k}><span>{k}</span><i><em className={v >= 0 ? "" : "negbar"} style={{ width: `${Math.min(100, Math.abs(v) / Math.max(1, ...bySession.map(([, x]) => Math.abs(x))) * 100)}%` }} /></i><b className={v >= 0 ? "pos" : "neg"}>{fmt$(v)}</b></div>) : <p className="mut">No linked trades yet.</p>}</div>
        <div className="card"><h3>Last trading days</h3><div className="daybars">{byDay.map(([k, v]) => <div key={k} title={`${k}: ${fmt$(v)}`}><i className={v >= 0 ? "" : "negbar"} style={{ height: `${Math.max(8, Math.abs(v) / maxDay * 100)}%` }} /><span>{new Date(k).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div>)}</div></div>
      </section>

      <section className="card">
        <div className="rowb"><h3 style={{ margin: 0 }}>Recent trades on {a.name}</h3><span className="mut">{trades.length} linked trades</span></div>
        {trades.length ? <div className="tablewrap"><table className="ptable"><thead><tr><th>Date</th><th>Symbol</th><th>Direction</th><th>Setup</th><th>R</th><th>P&L</th></tr></thead><tbody>{trades.slice(0, 10).map(t => <tr key={t.id}><td>{new Date(t.close).toLocaleDateString()}</td><td>{t.instrument}</td><td>{t.direction}</td><td>{t.setup || "—"}</td><td>{t.r.toFixed(2)}R</td><td className={t.pnl >= 0 ? "pos" : "neg"}>{fmt$(t.pnl)}</td></tr>)}</tbody></table></div> : <p className="mut">No linked trades yet — link trades to this account and analytics will fill in.</p>}
      </section>

      <section className="card">
        <h3>All accounts comparison</h3>
        <div className="tablewrap"><table className="ptable"><thead><tr><th>Account</th><th>Balance</th><th>Profit</th><th>Target</th><th>Buffer</th><th>Status</th></tr></thead><tbody>{S.map(o => <tr key={o.a.id} onClick={() => setSelId(o.a.id)} style={{ cursor: "pointer" }}><td>{o.a.name}</td><td>{money(o.s.bal)}</td><td className={o.s.profit >= 0 ? "pos" : "neg"}>{fmt$(o.s.profit)}</td><td>{o.s.target ? pct(o.tpct) : "Funded"}</td><td>{money(o.s.buffer)}</td><td>{o.s.status}</td></tr>)}</tbody></table></div>
      </section>
    </div>
  );
}
