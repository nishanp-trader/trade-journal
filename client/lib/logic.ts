// Core trading logic ported faithfully from trade-journal-vercel/app.html.
// Math, constants and demo generation are identical to the vanilla site so
// existing localStorage data and headline demo stats match exactly.

export const INST = { XAUUSD: { c: 100, d: 2 }, EURUSD: { c: 100000, d: 5 }, GBPUSD: { c: 100000, d: 5 }, NAS100: { c: 20, d: 1 } };
export const SETUPS = ["London Breakout", "EMA Pullback", "Key Level Rejection", "NY Reversal", "Range Sweep", "Trend Continuation"];
export const NOTES = ["Waited for price at the level, clean rejection.", "Followed the plan fully.", "Entered a bit early, still managed risk.", "News spike, stayed calm.", "Good patience today.", "Took partials at 1R.", "Chased slightly, lesson noted.", "Perfect EMA alignment across timeframes.", "Journalled right after close.", "Risk was correct for the account."];
export const MISTAKES = ["Chased entry", "Moved stop", "Oversized", "Early exit", "Revenge trade", "No confirmation"];
export const RTAGS = ["Early entry", "Chased", "Moved stop", "Oversized", "Left profit", "Revenge", "News event"];
export const MKT = { EURUSD: "Forex", GBPUSD: "Forex", XAUUSD: "CFD", NAS100: "CFD" };

export const fmt$ = v => (v < 0 ? "-" : "+") + "$" + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtP = (v, d = 2) => Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const dstr = d => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const easeOut = t => 1 - Math.pow(1 - t, 3);

export const FMT = {
  money: v => fmt$(v),
  pct: v => v.toFixed(1) + "%",
  int: v => String(Math.round(v)),
  pf: v => v.toFixed(2),
  r: v => (v >= 0 ? "+" : "") + v.toFixed(2) + "R",
  ret: v => (v >= 0 ? "+" : "") + v.toFixed(2) + "%",
  fee: v => (v > 0 ? "-$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "$0.00"),
};

export function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function calc(t) {
  const c = INST[t.instrument].c, s = t.direction === "Long" ? 1 : -1;
  const pnl = (t.exit - t.entry) * s * t.lots * c;
  const risk = Math.abs(t.entry - t.stop) * t.lots * c;
  const r = risk ? pnl / risk : 0;
  const rr = Math.abs(t.entry - t.stop) ? Math.abs(t.target - t.entry) / Math.abs(t.entry - t.stop) : 0;
  return { pnl, r, rr, risk };
}

export const PRANGE = { XAUUSD: [3000, 4000], EURUSD: [1.0, 1.2], GBPUSD: [1.15, 1.45], NAS100: [15000, 30000] };

export function badDemo(d) {
  if (!d || !Array.isArray(d.trades)) return false;
  const bad = d.trades.some(t => { const r = PRANGE[t.instrument]; return r && (t.entry < r[0] || t.entry > r[1] || t.exit < r[0] || t.exit > r[1]); });
  return bad && d.trades.length >= 80;
}

export function isOldDemo(d) {
  if (!d || !Array.isArray(d.trades) || d.trades.length !== 90 || !Array.isArray(d.accounts) || d.accounts.length !== 3) return false;
  const names = ["5K Funded", "50K Challenge", "100K Verification"];
  if (!d.accounts.every(a => names.includes(a.name) && a.start === "2026-09-11")) return false;
  if (!d.trades.every(t => !t.screenshot && SETUPS.includes(t.setup) && (!t.notes || NOTES.includes(t.notes)))) return false;
  let w = 0, gw = 0, gl = 0, net = 0;
  d.trades.forEach(t => { const p = calc(t).pnl; net += p; if (p > 0) { w++; gw += p; } else gl -= p; });
  const matched = w === 54 && gl > 0 && Math.abs(gw / gl - 1.59) < 0.02 && Math.abs(net - 9145.68) < 25;
  return !matched;
}

export function demo() {
  const R = rng(20261202), accounts = [
    { id: 1, name: "5K Funded", firm: "FTMO", size: 5000, type: "Static", dailyPct: 5, maxPct: 10, targetPct: 0, fee: 89, payouts: 412, start: "2026-09-11" },
    { id: 2, name: "50K Challenge", firm: "FTMO", size: 50000, type: "Static", dailyPct: 5, maxPct: 10, targetPct: 10, fee: 289, payouts: 0, start: "2026-09-11" },
    { id: 3, name: "100K Verification", firm: "E8 Markets", size: 100000, type: "Trailing", dailyPct: 5, maxPct: 8, targetPct: 8, fee: 489, payouts: 0, start: "2026-09-11" }];
  // Tuned to the app demo headline stats: 54W/36L, PF 1.59, Avg R +0.31R, net +$9,145.68.
  const groups = [
    { acc: 1, w: 11, l: 7, gw: 1058, gl: 650, wr: 12.1, lr: 3.85 },
    { acc: 2, w: 19, l: 11, gw: 8640, gl: 4200, wr: 15.9, lr: 6.05 },
    { acc: 3, w: 17, l: 10, gw: 11748.65, gl: 5200, wr: 14.8, lr: 5.5 },
    { acc: null, w: 7, l: 5, gw: 3200.18, gl: 1299.5, wr: 6.65, lr: 2.75 }];
  const insts = ["XAUUSD", "XAUUSD", "XAUUSD", "XAUUSD", "XAUUSD", "XAUUSD", "EURUSD", "GBPUSD", "NAS100", "XAUUSD"];
  function scaled(n, total, lo, hi) { const ws = Array.from({ length: n }, () => lo + R() * (hi - lo)); const sum = ws.reduce((a, b) => a + b, 0); return ws.map(x => x / sum * total); }
  let specs = [];
  groups.forEach(g => {
    const wp = scaled(g.w, g.gw, 0.55, 1.65), lp = scaled(g.l, g.gl, 0.55, 1.65), wr = scaled(g.w, g.wr, 0.45, 1.6), lr = scaled(g.l, g.lr, 0.25, 0.9);
    wp.forEach((p, i) => specs.push({ acc: g.acc, pnl: p, r: wr[i] }));
    lp.forEach((p, i) => specs.push({ acc: g.acc, pnl: -p, r: -lr[i] }));
  });
  function mk(spec, when) {
    const inst = insts[Math.floor(R() * insts.length)], dir = R() < .55 ? "Long" : "Short", s = dir === "Long" ? 1 : -1, c = INST[inst].c, d = INST[inst].d;
    const risk = Math.abs(spec.pnl / spec.r);
    const stopTyp = inst === "XAUUSD" ? 5 + R() * 7 : inst === "EURUSD" ? 0.0009 + R() * 0.0011 : inst === "GBPUSD" ? 0.0011 + R() * 0.0014 : 45 + R() * 75;
    const lots = Math.max(0.01, +(risk / (stopTyp * c)).toFixed(2));
    const stopDist = risk / (lots * c);
    const base = inst === "XAUUSD" ? 3380 + R() * 160 : inst === "EURUSD" ? 1.095 + R() * 0.01 : inst === "GBPUSD" ? 1.275 + R() * 0.01 : 21800 + R() * 600;
    const entry = +base.toFixed(d);
    const stop = +(entry - s * stopDist).toFixed(d), exit = +(entry + s * spec.pnl / (lots * c)).toFixed(d), target = +(entry + s * stopDist * (1.3 + R() * 0.7)).toFixed(d);
    const mistake = R() < .25, grades = ["A", "B", "B", "C", "C", "D", "F"];
    return { id: 0, instrument: inst, direction: dir, open: new Date(when).toISOString(), close: new Date(when + 3600000).toISOString(), entry, exit, stop, target, lots, setup: SETUPS[Math.floor(R() * 6)], grade: grades[Math.floor(R() * grades.length)], tags: R() < .4 ? ["gold"] : R() < .3 ? ["london"] : ["ny"], notes: "", mistakes: mistake ? [MISTAKES[Math.floor(R() * MISTAKES.length)]] : [], accountId: spec.acc, screenshot: "" };
  }
  // Order trades so the equity curve rises like the app demo (peak into 1 Dec).
  const curve = [[0, 0], [0.2, 1800], [0.4, 4200], [0.55, 4500], [0.68, 6500], [0.72, 9500], [0.79, 5200], [0.88, 8200], [1, 13297.33]];
  const targetAt = f => { for (let i = 1; i < curve.length; i++) { if (f <= curve[i][0]) { const [f0, v0] = curve[i - 1], [f1, v1] = curve[i]; return v0 + (v1 - v0) * (f - f0) / (f1 - f0); } } return 13297.33; };
  const start = new Date("2026-09-11T09:00:00").getTime(), end = new Date("2026-12-01T20:00:00").getTime();
  let trades = [], cum = 0; const pool = specs.slice();
  let firstIdx = pool.findIndex(x => x.r >= 1.2); if (firstIdx < 0) firstIdx = 0;
  for (let i = 0; i < 87; i++) {
    const f = i / 86; let pick;
    if (i === 0) { pick = firstIdx; } else { let best = 1e18; pool.forEach((x, j) => { const score = Math.abs(cum + x.pnl - targetAt(f)) + R() * 40; if (score < best) { best = score; pick = j; } }); }
    const spec = pool.splice(pick, 1)[0]; cum += spec.pnl;
    let when = start + f * (end - start); const dt = new Date(when); dt.setHours(9 + (i * 37) % 9, (i * 13) % 60, 0, 0); when = dt.getTime(); if (dt.getDay() === 0 || dt.getDay() === 6) when += 86400000;
    trades.push(mk(spec, when));
  }
  // 100K warning day: 3 losses on 2 Dec totalling -4151.65 (83% of the 5% daily limit)
  const warn = [
    { direction: "Long", entry: 3573.50, exit: 3565.25, stop: 3563.79, target: 3588.06, lots: 1.03, setup: "Key Level Rejection", grade: "C", when: "2026-12-02T14:21:00" },
    { direction: "Short", entry: 3566.37, exit: 3578.06, stop: 3577.19, target: 3550.14, lots: 1.34, setup: "Range Sweep", grade: "D", when: "2026-12-02T12:13:00" },
    { direction: "Long", entry: 3548.20, exit: 3539.57, stop: 3542.20, target: 3557.20, lots: 2.01, setup: "EMA Pullback", grade: "D", when: "2026-12-02T09:40:00" }];
  warn.forEach(w => { trades.push({ id: 0, instrument: "XAUUSD", direction: w.direction, open: new Date(new Date(w.when).getTime() - 3600000).toISOString(), close: new Date(w.when).toISOString(), entry: w.entry, exit: w.exit, stop: w.stop, target: w.target, lots: w.lots, setup: w.setup, grade: w.grade, tags: ["gold"], notes: "", mistakes: [], accountId: 3, screenshot: "" }); });
  trades.sort((a, b) => new Date(a.close).getTime() - new Date(b.close).getTime()); trades.forEach((t, i) => { t.id = i + 1; if (i % 3 === 0 || i < 6) t.notes = NOTES[i % NOTES.length]; });
  // Correct rounding drift on one unlinked XAUUSD win so the net lands on target.
  let net = trades.reduce((a, t) => a + calc(t).pnl, 0);
  const adj = trades.find(t => t.accountId === null && t.instrument === "XAUUSD" && calc(t).pnl > 0) || trades.find(t => t.instrument === "XAUUSD" && calc(t).pnl > 0);
  if (adj) { const delta = 9145.68 - net; const s = adj.direction === "Long" ? 1 : -1; adj.exit = +(adj.exit + s * delta / (adj.lots * INST[adj.instrument].c)).toFixed(INST[adj.instrument].d); }
  return { trades, accounts };
}

export function withCalc(db) {
  db.trades.forEach(t => Object.assign(t, calc(t)));
  return db;
}

export function stats(list) {
  const w = list.filter(t => t.pnl > 0), l = list.filter(t => t.pnl < 0);
  const gw = w.reduce((a, t) => a + t.pnl, 0), gl = -l.reduce((a, t) => a + t.pnl, 0);
  const net = list.reduce((a, t) => a + t.pnl, 0);
  return { net, n: list.length, w: w.length, l: l.length, wr: list.length ? w.length / list.length * 100 : 0, pf: gl ? gw / gl : 0, avgR: list.length ? list.reduce((a, t) => a + t.r, 0) / list.length : 0, gw, gl, avgW: w.length ? gw / w.length : 0, avgL: l.length ? -gl / l.length : 0, best: list.length ? Math.max(...list.map(t => t.pnl)) : 0, worst: list.length ? Math.min(...list.map(t => t.pnl)) : 0 };
}

export function accStats(db, a) {
  const ts = db.trades.filter(t => t.accountId === a.id);
  const profit = ts.reduce((s, t) => s + t.pnl, 0);
  const bal = a.size + profit;
  let peak = a.size, run = a.size;
  ts.slice().sort((x, y) => new Date(x.close).getTime() - new Date(y.close).getTime()).forEach(t => { run += t.pnl; peak = Math.max(peak, run); });
  const floor = a.type === "Trailing" ? peak - a.size * a.maxPct / 100 : a.size * (1 - a.maxPct / 100);
  const latest = ts.length ? new Date(Math.max(...ts.map(t => new Date(t.close)))) : new Date();
  const dayKeyStr = latest.toDateString();
  const today = ts.filter(t => new Date(t.close).toDateString() === dayKeyStr).reduce((s, t) => s + t.pnl, 0);
  const dailyLim = a.size * a.dailyPct / 100, target = a.size * a.targetPct / 100;
  let status = "Active"; if (bal <= floor || today <= -dailyLim) status = "Breached"; else if (target && profit >= target) status = "Passed";
  return { ts, profit, bal, peak, floor, buffer: bal - floor, today, dailyLim, target, status, netAfter: profit - a.fee + (a.payouts || 0), ret: profit / a.size * 100 };
}

export const feeOf = t => Math.max(0, +t.fee || +t.fees || +t.commission || 0);
export const grossOf = t => t.pnl + feeOf(t);
export const dayKey = d => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };

export function makeFormatters(settings) {
  const hide = settings.hide;
  return {
    mny: v => (hide ? "••••" : fmt$(v)),
    feeFmt: f => (hide ? "••••" : (f > 0 ? "-$" + f.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "$0.00")),
    fmtCompact: v => { const a = Math.abs(v); const s = v < 0 ? "-" : ""; return hide ? "••••" : s + "$" + (a >= 1000 ? (a / 1000).toFixed(1) + "k" : a.toFixed(0)); },
  };
}

export function time12(d) { const dt = new Date(d), h = dt.getHours(); return `${h % 12 || 12}:${String(dt.getMinutes()).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`; }
export function fmtDur(ms) { if (ms == null || !isFinite(ms)) return "—"; const m = Math.round(ms / 60000); if (m < 60) return m + "m"; const h = m / 60; if (h < 48) return (Math.round(h * 10) / 10) + "h"; return (Math.round(h / 24 * 10) / 10) + "d"; }
export function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }
export function fmtRangeDate(d, yr) { return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) + (yr ? " " + d.getFullYear() : ""); }

export function dashRangeTrades(db, dashRange) {
  const sorted = db.trades.slice().sort((a, b) => new Date(a.close).getTime() - new Date(b.close).getTime());
  const end = sorted.length ? new Date(sorted[sorted.length - 1].close) : new Date();
  let start;
  if (dashRange === "1W") start = new Date(end.getTime() - 7 * 86400000);
  else if (dashRange === "1M") start = new Date(end.getTime() - 30 * 86400000);
  else if (dashRange === "3M") start = new Date(end.getTime() - 90 * 86400000);
  else if (dashRange === "YTD") start = new Date(end.getFullYear(), 0, 1);
  else start = sorted.length ? new Date(sorted[0].close) : end;
  const list = dashRange === "ALL" ? sorted : sorted.filter(t => new Date(t.close) >= start);
  return { list, start, end };
}

export function dashStats(list, settings) {
  const be = settings.be;
  const wins = list.filter(t => t.pnl > be), losses = list.filter(t => t.pnl < -be), bes = list.filter(t => Math.abs(t.pnl) <= be);
  const fees = list.reduce((a, t) => a + feeOf(t), 0), net = list.reduce((a, t) => a + t.pnl, 0), gross = net + fees, totalR = list.reduce((a, t) => a + t.r, 0);
  const gw = wins.reduce((a, t) => a + grossOf(t), 0), gl = -losses.reduce((a, t) => a + grossOf(t), 0);
  const daysMap = {}; list.forEach(t => { const k = dayKey(t.close); daysMap[k] = (daysMap[k] || 0) + t.pnl; });
  const dayVals = Object.keys(daysMap).sort().map(k => daysMap[k]);
  let cum = 0, peak = 0, maxDD = 0; list.forEach(t => { cum += t.pnl; peak = Math.max(peak, cum); maxDD = Math.max(maxDD, peak - cum); });
  const avgW = wins.length ? wins.reduce((a, t) => a + t.pnl, 0) / wins.length : 0, avgL = losses.length ? -losses.reduce((a, t) => a + t.pnl, 0) / losses.length : 0;
  const avgWR = wins.length ? wins.reduce((a, t) => a + t.r, 0) / wins.length : 0, avgLR = losses.length ? -losses.reduce((a, t) => a + t.r, 0) / losses.length : 0;
  const durs = list.map(t => new Date(t.close).getTime() - new Date(t.open).getTime()).filter(x => isFinite(x) && x >= 0);
  let curStreak = 0, curKind = "flat";
  if (dayVals.length) { const last = dayVals[dayVals.length - 1]; curKind = last > 0 ? "green" : last < 0 ? "red" : "flat"; if (curKind !== "flat") { for (let i = dayVals.length - 1; i >= 0; i--) { if (curKind === "green" ? dayVals[i] > 0 : dayVals[i] < 0) curStreak++; else break; } } }
  let bestGreen = 0, runG = 0; dayVals.forEach(v => { runG = v > 0 ? runG + 1 : 0; bestGreen = Math.max(bestGreen, runG); });
  return {
    be, net, fees, gross, totalR, n: list.length, w: wins.length, l: losses.length, beN: bes.length,
    wr: (wins.length + losses.length) ? wins.length / (wins.length + losses.length) * 100 : 0,
    gw, gl, pf: gl ? gw / gl : (gw ? 999 : 0), avgW, avgL, avgWR, avgLR, rrr: avgL ? avgW / avgL : null,
    expectancy: list.length ? net / list.length : 0, avgR: list.length ? totalR / list.length : 0,
    days: dayVals.length, bestDay: dayVals.length ? Math.max(...dayVals) : 0, worstDay: dayVals.length ? Math.min(...dayVals) : 0, maxDD, dayVals,
    dur: durs.length ? durs.reduce((a, b) => a + b, 0) / durs.length : null, durN: durs.length, curStreak, curKind, bestGreen,
    notes: list.filter(t => t.notes && String(t.notes).trim()).length, reviewed: list.filter(t => t.reviewed).length, mistakes: list.filter(t => t.mistakes && t.mistakes.length).length,
  };
}

export function edgeScore(list, ds) {
  const clamp100 = v => clamp(Math.round(v), 0, 100);
  const mistakeRate = list.length ? ds.mistakes / list.length : 0;
  const pfPart = ds.pf >= 999 ? 100 : 30 + (ds.pf - 1) * 80;
  const profitability = list.length ? clamp100(pfPart + ds.avgR * 35) : 0;
  const avgLossR = ds.l ? ds.avgLR : 0;
  const ddRatio = (ds.gw + ds.gl) ? ds.maxDD / (ds.gw + ds.gl) : 0;
  const risk = list.length ? clamp100(100 - mistakeRate * 110 - Math.max(0, avgLossR - 0.9) * 35 - Math.max(0, ddRatio - 0.25) * 60) : 0;
  let consistency = 0;
  if (ds.dayVals.length) {
    const pos = ds.dayVals.filter(v => v > 0).length / ds.dayVals.length;
    const mean = ds.dayVals.reduce((a, b) => a + b, 0) / ds.dayVals.length;
    const sd = Math.sqrt(ds.dayVals.reduce((a, b) => a + (b - mean) * (b - mean), 0) / ds.dayVals.length);
    const meanAbs = ds.dayVals.reduce((a, b) => a + Math.abs(b), 0) / ds.dayVals.length;
    const cv = sd / ((meanAbs + sd) || 1);
    consistency = clamp100(pos * 65 + (1 - cv) * 35);
  }
  const discipline = list.length ? clamp100(100 - mistakeRate * 120) : 0;
  const review = list.length && ds.reviewed ? clamp100(ds.reviewed / list.length * 100) : (list.length && ds.notes ? clamp100(ds.notes / list.length * 100) : null);
  const bars = [{ label: "Profitability", val: profitability }, { label: "Risk management", val: risk }, { label: "Consistency", val: consistency }, { label: "Discipline", val: discipline }, { label: "Review habit", val: review }];
  const measured = bars.filter(b => b.val != null);
  const score = measured.length ? Math.round(measured.reduce((a, b) => a + b.val, 0) / measured.length) : 0;
  const weakest = measured.length ? measured.slice().sort((a, b) => a.val - b.val)[0] : bars[0];
  const msgs = { Profitability: "Profitability is your weakest link — cut the setups that lose the most.", "Risk management": "Risk management is your weakest link — size down and respect the stop.", Consistency: "Consistency is your weakest link — smooth out the day-to-day swings.", Discipline: "Discipline is your weakest link — follow the plan on every trade.", "Review habit": "Review habit is your weakest link — add notes after trades so patterns get reviewed." };
  const status = score >= 70 ? "Strong" : score >= 45 ? "Stable" : "At risk";
  return { score, status, bars, weakest, msg: list.length ? msgs[weakest.label] : "Log trades to measure your edge." };
}

export function tradeEdge(t) {
  let s = 50 + t.r * 12;
  const g = { A: 15, B: 10, C: 0, D: -10, F: -20 }[t.grade] || 0;
  s += g; s -= (t.mistakes ? t.mistakes.length : 0) * 8;
  if (t.setup) s += 5;
  if (t.rating) s += (t.rating - 3) * 3;
  return clamp(Math.round(s), 0, 100);
}

// ---- sparklines & generated chart (returns SVG markup, same geometry as vanilla) ----
export function sparkPath(values, w = 104, h = 40) {
  if (!values || values.length < 2) return "";
  const mn = Math.min(...values), mx = Math.max(...values), rg = (mx - mn) || 1;
  const pts = values.map((v, i) => [i / (values.length - 1) * w, h - 3 - (v - mn) / rg * (h - 6)]);
  return pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
}

export function thumbSVG(t) {
  const R = rng(t.id * 77 + 5), n = 34, dirSign = t.direction === "Long" ? 1 : -1, trend = dirSign * (t.pnl >= 0 ? 1 : -1);
  let price = 0; const raw = [];
  for (let i = 0; i < n; i++) {
    const p = i / (n - 1), open = price;
    const path = trend * (p * .82 + Math.sin(p * Math.PI * 1.18) * .34) + Math.sin(p * Math.PI * 2.2 + (R() * 1.4)) * .08;
    const close = path + (R() - .5) * .13;
    const high = Math.max(open, close) + .025 + R() * .075, low = Math.min(open, close) - .025 - R() * .075;
    raw.push({ open, close, high, low }); price = close;
  }
  const mn = Math.min(...raw.map(c => c.low)), mx = Math.max(...raw.map(c => c.high)), range = (mx - mn) || 1, Y = v => 28 + (mx - v) / range * 272;
  let c = "";
  raw.forEach((k, i) => {
    const x = 18 + i * 19.1, col = k.close >= k.open ? "#3ddc97" : "#ff5d6c", y1 = Y(k.high), y2 = Y(k.low), yo = Y(k.open), yc = Y(k.close), top = Math.min(yo, yc), h = Math.max(4, Math.abs(yc - yo));
    c += `<line x1="${(x + 5.5).toFixed(1)}" y1="${y1.toFixed(1)}" x2="${(x + 5.5).toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="1.6"/><rect class="candle" x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="11" height="${h.toFixed(1)}" fill="${col}"/>`;
  });
  return `<svg viewBox="0 0 680 340" preserveAspectRatio="none" data-candles="${n}"><rect width="680" height="340" fill="#0d1417"/>${c}</svg>`;
}

// ---- canvas equity (Journal) with in-place morph support, ported from drawEquity ----
export function equitySeries(list, range) {
  const days = { "1W": 7, "1M": 30, "3M": 90 }[range];
  let L = list.slice().sort((a, b) => new Date(a.close).getTime() - new Date(b.close).getTime());
  if (days && L.length) { const cut = new Date(L[L.length - 1].close).getTime() - days * 86400000; L = L.filter(t => new Date(t.close).getTime() >= cut); }
  let run = 0; const pts = L.map(t => run += t.pnl);
  let peak = -1e18; const dd = pts.map(p => { peak = Math.max(peak, p); return p - peak; });
  return { L, pts, dd };
}

export function drawEquity(cv, list, range, opts, reducedMotion) {
  if (!cv) return null;
  const { L, pts, dd } = equitySeries(list, range);
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 800, H = cv.clientHeight || 300;
  cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext("2d"); x.scale(dpr, dpr); x.clearRect(0, 0, W, H);
  if (!L.length) return { pts: [], dd: [], mx: 0, mn: 0 };
  const rawMx = Math.max(...pts, 0), rawMn = Math.min(...dd, 0);
  const step = Math.max(100, Math.round(((rawMx - rawMn) / 4) / 500) * 500);
  const mx = Math.ceil(rawMx / step) * step, mn = Math.floor(rawMn / step) * step;
  const padL = 52, padR = 14, padT = 14, padB = 30, pw = W - padL - padR, ph = H - padT - padB;
  const X = i => padL + i / (pts.length - 1 || 1) * pw, Y = v => padT + (mx - v) / ((mx - mn) || 1) * ph;
  const fmtK = v => v === 0 ? "$0" : (v < 0 ? "-$" : "$") + (Math.abs(v) / 1000).toFixed(1) + "k";
  x.font = "11px Inter"; x.textAlign = "right";
  for (let v = mn; v <= mx + 0.5; v += step) { x.fillStyle = "#7d8788"; x.fillText(fmtK(v), padL - 8, Y(v) + 4); x.strokeStyle = "rgba(255,255,255,.045)"; x.beginPath(); x.moveTo(padL, Y(v)); x.lineTo(W - padR, Y(v)); x.stroke(); }
  x.strokeStyle = "rgba(255,255,255,.14)"; x.beginPath(); x.moveTo(padL, Y(0)); x.lineTo(W - padR, Y(0)); x.stroke();
  const smooth = (vals, n) => { n = n || vals.length; x.beginPath(); x.moveTo(X(0), Y(vals[0])); for (let i = 1; i < n - 1; i++) { const mxp = (X(i) + X(i + 1)) / 2, myp = (Y(vals[i]) + Y(vals[i + 1])) / 2; x.quadraticCurveTo(X(i), Y(vals[i]), mxp, myp); } if (n > 1) x.lineTo(X(n - 1), Y(vals[n - 1])); };
  const gr = x.createLinearGradient(0, padT, 0, Y(0)); gr.addColorStop(0, "rgba(242,182,60,.32)"); gr.addColorStop(1, "rgba(242,182,60,.02)");
  const grR = x.createLinearGradient(0, Y(0), 0, H - padB); grR.addColorStop(0, "rgba(255,93,108,.05)"); grR.addColorStop(1, "rgba(255,93,108,.28)");
  const labels = () => { x.fillStyle = "#7d8788"; x.textAlign = "center"; const ticks = Math.min(W > 700 ? 11 : 6, L.length); for (let i = 0; i < ticks; i++) { const idx = Math.round(i / (ticks - 1 || 1) * (L.length - 1)); const lab = range === "1W" && i === 0 ? "Start" : new Date(L[idx].close).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); x.fillText(lab, X(idx), H - 8); } };
  const series = { pts: pts.slice(), dd: dd.slice(), mx, mn };
  const morph = opts && opts.morph && opts.morph.pts && opts.morph.pts.length ? opts.morph : null;
  const rs = (vals, n) => { if (!vals.length) return Array(n).fill(0); if (vals.length === 1) return Array(n).fill(vals[0]); return Array.from({ length: n }, (_, i) => { const xx = i / (n - 1 || 1) * (vals.length - 1), a = Math.floor(xx), b = Math.min(vals.length - 1, a + 1); return vals[a] + (vals[b] - vals[a]) * (xx - a); }); };
  let fromPts = null, fromDd = null;
  if (morph) { const pr = (morph.mx - morph.mn) || 1; fromPts = rs(morph.pts.map(v => (v - morph.mn) / pr), pts.length); fromDd = rs(morph.dd.map(v => (v - morph.mn) / pr), pts.length); }
  const grid = () => { for (let v = mn; v <= mx + 0.5; v += step) { x.strokeStyle = "rgba(255,255,255,.045)"; x.beginPath(); x.moveTo(padL, Y(v)); x.lineTo(W - padR, Y(v)); x.stroke(); } x.strokeStyle = "rgba(255,255,255,.14)"; x.beginPath(); x.moveTo(padL, Y(0)); x.lineTo(W - padR, Y(0)); x.stroke(); };
  const shape = (pv, dv, alpha) => {
    grid(); x.save(); x.globalAlpha = alpha; const n = pv.length;
    smooth(pv, n); x.lineTo(X(n - 1), Y(0)); x.lineTo(X(0), Y(0)); x.closePath(); x.fillStyle = gr; x.fill();
    smooth(dv, n); x.lineTo(X(n - 1), Y(0)); x.lineTo(X(0), Y(0)); x.closePath(); x.fillStyle = grR; x.fill();
    smooth(pv, n); x.strokeStyle = "#f2b63c"; x.lineWidth = 2.2; x.lineJoin = "round"; x.lineCap = "round"; x.stroke(); x.restore();
  };
  const frame = p => {
    if (morph) { const e = easeOut(p), sc = (mx - mn) || 1; const pv = pts.map((v, i) => mn + (fromPts[i] + (((v - mn) / sc) - fromPts[i]) * e) * sc); const dv = dd.map((v, i) => mn + (fromDd[i] + (((v - mn) / sc) - fromDd[i]) * e) * sc); shape(pv, dv, 1); labels(); return; }
    const e = easeOut(p), n = Math.max(2, Math.round(pts.length * e)); shape(pts.slice(0, n), dd.slice(0, n), Math.min(1, e * 1.4)); if (p >= 1) labels();
  };
  cancelAnimationFrame(cv._raf);
  if (reducedMotion || (opts && opts.instant)) { frame(1); }
  else {
    const t0 = performance.now(), dur = morph ? 650 : 850;
    const stepf = now => { const p = Math.min(1, (now - t0) / dur); x.clearRect(padL - 1, padT - 2, W - padL + 1, H - padT + 2); frame(p); if (p < 1) cv._raf = requestAnimationFrame(stepf); };
    cv._raf = requestAnimationFrame(stepf);
  }
  return series;
}

export function drawLine(cv, series, floorVal) {
  if (!cv) return;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 420, H = cv.clientHeight || 160;
  cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext("2d"); x.scale(dpr, dpr);
  if (!series.length) return;
  const mx = Math.max(...series, floorVal), mn = Math.min(...series, floorVal);
  const X = i => 6 + i / (series.length - 1 || 1) * (W - 12), Y = v => 6 + (mx - v) / (mx - mn || 1) * (H - 16);
  x.beginPath(); series.forEach((p, i) => i ? x.lineTo(X(i), Y(p)) : x.moveTo(X(i), Y(p))); x.strokeStyle = "#3ddc97"; x.lineWidth = 2; x.stroke();
  x.beginPath(); x.moveTo(6, Y(floorVal)); x.lineTo(W - 6, Y(floorVal)); x.strokeStyle = "#ff5d6c"; x.setLineDash([5, 4]); x.stroke(); x.setLineDash([]);
  x.fillStyle = "#7d8788"; x.font = "11px Inter"; x.fillText("floor " + fmt$(floorVal), 8, Y(floorVal) - 4);
}

// ---- analytics helpers ----
export function grpRows(list, key, settings) {
  const m = {}; list.forEach(t => { const k = key(t); (m[k] = m[k] || []).push(t); });
  return Object.entries(m).map(([k, ts]) => { const rows = ts as any[]; const s = dashStats(rows, settings); return { k, n: rows.length, wr: s.wr, net: s.net, avgR: s.avgR, pf: s.pf }; });
}

export function anFilter(db, f) {
  let L = db.trades.slice().sort((a, b) => new Date(a.close).getTime() - new Date(b.close).getTime());
  if (!L.length) return { list: L, start: null, end: null };
  const end = new Date(L[L.length - 1].close); let start = new Date(L[0].close);
  if (f.range === "1W") start = new Date(end.getTime() - 7 * 86400000);
  else if (f.range === "1M") start = new Date(end.getTime() - 30 * 86400000);
  else if (f.range === "3M") start = new Date(end.getTime() - 90 * 86400000);
  else if (f.range === "YTD") start = new Date(end.getFullYear(), 0, 1);
  else if (f.range === "Custom") { if (f.from) start = new Date(f.from + "T00:00:00"); }
  let endBound = null; if (f.range === "Custom" && f.to) endBound = new Date(f.to + "T23:59:59");
  let list = L.filter(t => new Date(t.close) >= start && (!endBound || new Date(t.close) <= endBound));
  if (f.acc !== "All") list = list.filter(t => f.acc === "Unlinked" ? t.accountId == null : t.accountId == f.acc);
  if (f.inst !== "All") list = list.filter(t => t.instrument === f.inst);
  if (f.dir !== "All") list = list.filter(t => t.direction === f.dir);
  if (f.setup !== "All") list = list.filter(t => (t.setup || "No setup") === f.setup);
  return { list, start, end: endBound || end };
}

export function anPrev(db, f, start, end, settings) {
  if (!start || !end || f.range === "ALL") return null;
  const len = end - start; if (!(len > 0)) return null;
  const ps = new Date(start.getTime() - len), pe = new Date(start.getTime() - 1);
  let L = db.trades.filter(t => new Date(t.close) >= ps && new Date(t.close) <= pe);
  if (f.acc !== "All") L = L.filter(t => f.acc === "Unlinked" ? t.accountId == null : t.accountId == f.acc);
  if (f.inst !== "All") L = L.filter(t => t.instrument === f.inst);
  if (f.dir !== "All") L = L.filter(t => t.direction === f.dir);
  if (f.setup !== "All") L = L.filter(t => (t.setup || "No setup") === f.setup);
  return dashStats(L, settings);
}

export function drawAnChart(cv, series, days, color, fill, prevSeries, reducedMotion) {
  if (!cv) return null;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 800, H = cv.clientHeight || 200;
  cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext("2d"); x.scale(dpr, dpr); x.clearRect(0, 0, W, H);
  if (!series.length) return null;
  const mx = Math.max(...series, 0), mn = Math.min(...series, 0), padL = 52, padR = 12, padT = 12, padB = 22, pw = W - padL - padR, ph = H - padT - padB;
  const X = i => padL + i / (series.length - 1 || 1) * pw, Y = v => padT + (mx - v) / ((mx - mn) || 1) * ph;
  const fmtK = v => v === 0 ? "$0" : (v < 0 ? "-$" : "$") + (Math.abs(v) / 1000).toFixed(1) + "k";
  x.font = "11px Inter"; x.textAlign = "right";
  const line = vals => { x.beginPath(); vals.forEach((v, i) => i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v))); };
  const render2 = vals => {
    x.clearRect(0, 0, W, H);
    for (let i = 0; i <= 4; i++) { const v = mn + (mx - mn) * i / 4; x.fillStyle = "#7d8788"; x.fillText(fmtK(v), padL - 6, Y(v) + 4); x.strokeStyle = "rgba(255,255,255,.05)"; x.beginPath(); x.moveTo(padL, Y(v)); x.lineTo(W - padR, Y(v)); x.stroke(); }
    line(vals); x.lineTo(X(vals.length - 1), Y(0)); x.lineTo(X(0), Y(0)); x.closePath(); x.fillStyle = fill; x.fill();
    line(vals); x.strokeStyle = color; x.lineWidth = 2.2; x.lineJoin = "round"; x.stroke();
    x.strokeStyle = "rgba(255,255,255,.16)"; x.beginPath(); x.moveTo(padL, Y(0)); x.lineTo(W - padR, Y(0)); x.stroke();
    x.fillStyle = "#7d8788"; x.textAlign = "center"; const tk = Math.min(8, days.length);
    for (let i = 0; i < tk; i++) { const idx = Math.round(i / (tk - 1 || 1) * (days.length - 1)); x.fillText(new Date(days[idx]).toLocaleDateString("en-GB", { day: "numeric", month: "short" }), X(idx), H - 6); }
  };
  cancelAnimationFrame(cv._raf);
  if (reducedMotion || !prevSeries || !prevSeries.length) { render2(series); }
  else {
    const n = series.length;
    const rs = vals => Array.from({ length: n }, (_, i) => { const xx = i / (n - 1 || 1) * (vals.length - 1), a = Math.floor(xx), b = Math.min(vals.length - 1, a + 1); return vals[a] + (vals[b] - vals[a]) * (xx - a); });
    const f = rs(prevSeries); const t0 = performance.now();
    const stepf = now => { const p = Math.min(1, (now - t0) / 600), e = easeOut(p); render2(series.map((v, i) => f[i] + (v - f[i]) * e)); if (p < 1) cv._raf = requestAnimationFrame(stepf); };
    cv._raf = requestAnimationFrame(stepf);
  }
  return { X, Y, mx, mn, padL, pw };
}

// ---- share card (ported from drawShare) ----
export function drawShare(cv, t, db, shareSize, name) {
  if (!cv || !t) return;
  const dims = { Story: [1080, 1920], Post: [1080, 1080], Landscape: [1920, 1080] }[shareSize];
  const [W, H] = dims; cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#041222"); g.addColorStop(1, "#0a2a52"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(120,180,240,.10)"; x.lineWidth = 1;
  for (let i = 0; i < W; i += 90) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let i = 0; i < H; i += 90) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
  const m = Math.round(Math.min(W, H) * .09), S = Math.min(W, H) / 1080, win = t.pnl >= 0;
  const acc = db.accounts.find(a => a.id === t.accountId); const pct = acc ? t.pnl / acc.size * 100 : null; const d = INST[t.instrument].d;
  x.save(); x.translate(W - m - 430 * S, m); x.scale(S, S); x.fillStyle = win ? "#1e6eeb" : "#eb3c50"; x.shadowColor = win ? "rgba(47,140,255,.7)" : "rgba(255,93,108,.7)"; x.shadowBlur = 36;
  x.beginPath(); const pts = win ? [[110, 300], [350, 60], [297, 7], [474, 14], [481, 191], [428, 138], [188, 378]] : [[188, 12], [428, 252], [481, 199], [474, 376], [297, 383], [350, 330], [110, 90]];
  pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); x.restore();
  const F = (w, s, f = "Inter") => `${w} ${Math.round(s * S)}px ${f},sans-serif`;
  x.fillStyle = "#fff"; x.font = F(800, 54); x.fillText("TJ", m, m + 54 * S); x.fillStyle = "#2f8cff"; x.fillRect(m, m + 66 * S, 66 * S, 7 * S);
  x.fillStyle = "#fff"; x.font = F(700, 30); x.fillText("Trade Journal", m + 92 * S, m + 30 * S); x.fillStyle = "#a8bcd2"; x.font = F(400, 17); x.fillText("Track. Analyze. Grow.", m + 93 * S, m + 58 * S);
  const midY = H * 0.36; x.fillStyle = "#fff"; x.font = F(400, 46); x.fillText("Trade P&L", m, midY);
  x.font = F(700, 26); x.fillStyle = t.direction === "Long" ? "#3ddc97" : "#ff5d6c"; x.fillText(t.direction, m, midY + 58 * S);
  const dw = x.measureText(t.direction).width; x.fillStyle = "#a8bcd2"; x.font = F(400, 26); x.fillText(`|  ${t.lots} Lots  |`, m + dw + 14 * S, midY + 58 * S);
  const lw = x.measureText(`|  ${t.lots} Lots  |`).width; x.fillStyle = "#fff"; x.font = F(700, 26); x.fillText(t.instrument, m + dw + lw + 28 * S, midY + 58 * S);
  const pnlTxt = (win ? "+" : "-") + "$" + Math.abs(t.pnl).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  x.font = F(800, 96); x.fillStyle = win ? "#2f8cff" : "#ff5d6c"; x.fillText(pnlTxt, m, midY + 170 * S);
  const pw = x.measureText(pnlTxt).width; x.fillStyle = "#fff"; x.font = F(700, 34); x.fillText("USD", m + pw + 16 * S, midY + 170 * S);
  const chip = pct == null ? `${t.r >= 0 ? "+" : ""}${t.r.toFixed(2)}R` : `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}% ${win ? "growth" : "loss"}  ·  ${t.r >= 0 ? "+" : ""}${t.r.toFixed(2)}R`;
  x.font = F(700, 26); const cw = x.measureText(chip).width + 56 * S;
  x.fillStyle = win ? "rgba(16,52,92,.95)" : "rgba(80,20,30,.95)"; x.strokeStyle = win ? "#2f8cff" : "#ff5d6c";
  x.beginPath(); x.roundRect(m, midY + 200 * S, cw, 56 * S, 28 * S); x.fill(); x.stroke();
  x.fillStyle = "#fff"; x.textAlign = "center"; x.fillText(chip, m + cw / 2, midY + 237 * S); x.textAlign = "left";
  x.fillStyle = "#a8bcd2"; x.font = F(400, 24); x.fillText("Entry Price", m, midY + 320 * S); x.fillText("Exit Price", m + 336 * S, midY + 320 * S);
  x.fillStyle = "#fff"; x.font = F(700, 38, "'JetBrains Mono'"); x.fillText(fmtP(t.entry, d), m, midY + 366 * S); x.fillText(fmtP(t.exit, d), m + 336 * S, midY + 366 * S);
  const fy = H - m;
  x.beginPath(); x.arc(m + 42 * S, fy - 42 * S, 42 * S, 0, 7); x.fillStyle = "#143c69"; x.fill(); x.strokeStyle = "#78b4f0"; x.stroke();
  x.fillStyle = "#fff"; x.font = F(800, 34); x.textAlign = "center"; x.fillText((name[0] || "N").toUpperCase(), m + 42 * S, fy - 30 * S); x.textAlign = "left";
  x.font = F(700, 27); x.fillText(name, m + 108 * S, fy - 52 * S); x.fillStyle = "#a8bcd2"; x.font = F(400, 19); x.fillText(`${dstr(t.close)} · ${acc ? acc.name : "Trade Journal"}`, m + 108 * S, fy - 18 * S);
  x.fillStyle = "#fff"; x.font = F(800, 52); x.textAlign = "right"; x.fillText("TJ", W - m, fy - 16 * S); x.textAlign = "left";
}

export function downloadBlob(b, name) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export const NAV = [["journal", "Dashboard", "Overview & P&L"], ["trades", "Trades", "History & screenshots"], ["analytics", "Analytics", "Stats & patterns"], ["prop", "Prop Firm", "Challenge accounts"], ["risk", "Risk Tools", "Position sizing"]];
