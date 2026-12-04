import { Pencil } from "lucide-react";
import Textarea from "../ui/textarea.tsx";
import Select from "../ui/select.tsx";
import { useEffect, useMemo, useState } from "react";
import { fmt$, fmtP, INST, SETUPS, RTAGS, dashStats, dayKey, time12, fmtDur, feeOf, tradeEdge, clamp } from "../../lib/logic.ts";
import { AnimatedBar } from "../ui/animation.tsx";
import { TradeThumb } from "./overlays.jsx";

export default function Review({ db, settings, reviewId, setReviewId, onBack, onShare, onEdit, onSaveReview, onLightbox, toast }) {
  const [rvStatus, setRvStatus] = useState("All");
  const [rvInst, setRvInst] = useState("All");
  const [rvSetup, setRvSetup] = useState("All");
  const t = db.trades.find(x => x.id === reviewId) || db.trades[0];

  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState(new Set());
  const [notes, setNotes] = useState("");
  const [setupSel, setSetupSel] = useState("");

  useEffect(() => {
    if (!t) return;
    setRating(t.rating || 0);
    setTags(new Set(t.reviewTags || []));
    setNotes(t.notes || "");
    setSetupSel(t.setup || "");
  }, [t && t.id]);

  const queue = useMemo(() => {
    let L = db.trades.slice().sort((a, b) => new Date(b.close) - new Date(a.close));
    if (rvStatus === "Unreviewed") L = L.filter(x => !x.reviewed);
    if (rvStatus === "Reviewed") L = L.filter(x => x.reviewed);
    if (rvInst !== "All") L = L.filter(x => x.instrument === rvInst);
    if (rvSetup !== "All") L = L.filter(x => (x.setup || "No setup") === rvSetup);
    return L;
  }, [db, rvStatus, rvInst, rvSetup]);

  if (!t) return <><h1>Trade Review</h1><p className="mut">No trades to review yet.</p></>;

  const reviewedN = db.trades.filter(x => x.reviewed).length;
  const dayTrades = db.trades.filter(x => dayKey(x.close) === dayKey(t.close));
  const dss = dashStats(dayTrades, settings);
  const risked = Math.abs(t.risk || 0);
  const es = tradeEdge(t);
  const scored = db.trades.slice().sort((a, b) => new Date(a.close) - new Date(b.close));
  const idx = scored.findIndex(x => x.id === t.id);
  const prev = idx > 0 ? scored[idx - 1] : null;
  const prevEs = prev ? tradeEdge(prev) : null;
  const setupTrades = t.setup ? db.trades.filter(x => x.setup === t.setup) : [];
  const ss = dashStats(setupTrades, settings);
  const sWins = setupTrades.filter(x => x.pnl > 0).length;
  const durMs = new Date(t.close) - new Date(t.open);
  const hasDur = isFinite(durMs) && durMs > 0;
  const impact = prev == null ? "First scored trade — there's no earlier score to compare against." : `${es >= prevEs ? "Up" : "Down"} ${Math.abs(es - prevEs)} vs the previous trade's score of ${prevEs}.`;
  const comp = [["R quality", clamp(Math.round(50 + t.r * 20), 0, 100)], ["Grade", { A: 95, B: 80, C: 55, D: 30, F: 10 }[t.grade] || 50], ["Discipline", clamp(100 - (t.mistakes ? t.mistakes.length : 0) * 25 - (t.reviewTags ? t.reviewTags.length : 0) * 10, 0, 100)], ["Setup", t.setup ? 80 : 20]];
  const statsRows = [
    ["R MULTIPLE", (t.r >= 0 ? "+" : "") + t.r.toFixed(2) + "R", t.r >= 0 ? "pos" : "neg", "risked " + fmt$(risked).replace("+", "")],
    ["NET P&L", fmt$(t.pnl), t.pnl >= 0 ? "pos" : "neg", "after " + fmt$(feeOf(t)).replace("+", "") + " fees"],
    ["SESSION P&L", fmt$(dss.net), dss.net >= 0 ? "pos" : "neg", new Date(t.close).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })],
    ["SESSION WIN RATE", dss.wr.toFixed(0) + "%", "", dss.w + "/" + (dss.w + dss.l) + " decisive"],
    ["SESSION AVG R", (dss.avgR >= 0 ? "+" : "") + dss.avgR.toFixed(2) + "R", dss.avgR >= 0 ? "pos" : "neg", dss.n + " trades that day"],
  ];

  const advance = (savedDb) => {
    const source = savedDb || db;
    const next = source.trades.slice().sort((a, b) => new Date(b.close) - new Date(a.close)).find(x => !x.reviewed && x.id !== t.id);
    if (next) setReviewId(next.id);
    else { onBack(); toast("Review queue complete"); }
  };

  return (
    <div className="reviewPage">
      <div className="rvhead">
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <button className="btn2" onClick={onBack}>← Trades</button>
          <div><h1 style={{ margin: 0 }}>Trade Review</h1><div className="mut">{t.instrument} · {t.direction} · {t.lots} lots</div></div>
        </div>
        <div className="rvheadActions">
          <button className="btn2" onClick={() => onShare(t)}>Share</button>
          <button className="btn2" onClick={() => advance()}>Skip</button>
          <button className="goldbtn" onClick={() => {
            const nextDb = onSaveReview(t.id, { reviewed: true, rating: rating || null, reviewTags: [...tags], notes, setup: setupSel });
            toast("Review saved");
            advance(nextDb);
          }}>Save &amp; next →</button>
        </div>
      </div>

      <div className="rvgrid">
        <div className="card rvqueue" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: 14 }}>
            <div className="rowb"><span className="eyebrow">REVIEW QUEUE</span><span className="mut">{reviewedN}/{db.trades.length} reviewed</span></div>
            <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
              <Select style={{ flex: 1 }} value={rvStatus} onChange={e => setRvStatus(e.target.value)}>{["All", "Unreviewed", "Reviewed"].map(s => <option key={s}>{s}</option>)}</Select>
              <Select style={{ flex: 1 }} value={rvInst} onChange={e => setRvInst(e.target.value)}><option>All</option>{Object.keys(INST).map(i => <option key={i}>{i}</option>)}</Select>
              <Select style={{ flex: 1 }} value={rvSetup} onChange={e => setRvSetup(e.target.value)}><option>All</option>{SETUPS.map(s => <option key={s}>{s}</option>)}</Select>
            </div>
          </div>
          <div className="qlist">
            {queue.length ? queue.map(x => (
              <div className={`qrow ${x.id === t.id ? "on" : ""}`} key={x.id} onClick={() => setReviewId(x.id)}>
                <div className="qtop">
                  <span><b className="qtime">{time12(x.close)}</b><span className={`pill ${x.direction === "Long" ? "g" : "r"}`}>{x.direction.toUpperCase()}</span>{x.reviewed && <span className="qcheck" title="Reviewed">✓</span>}</span>
                  <b className={`qpnl mono ${x.pnl >= 0 ? "pos" : "neg"}`}>{fmt$(x.pnl)}</b>
                </div>
                <div className="qsub"><span>{x.instrument} · {x.lots} lots</span><span className="mono">{x.r >= 0 ? "+" : ""}{x.r.toFixed(2)}R</span></div>
                <AnimatedBar pct={tradeEdge(x)} fillClass={x.pnl < 0 ? "negbar" : ""} />
              </div>
            )) : <p className="mut" style={{ padding: 12 }}>No trades in this queue filter.</p>}
          </div>
        </div>

        <div>
          <div className="rvstats rvstats3">
            {statsRows.map(s => (
              <div className="rvstat" key={s[0]}>
                <div className="eyebrow">{s[0]}</div>
                <div className={`mono ${s[2]}`} style={{ fontSize: 21, fontWeight: 800, margin: "6px 0 3px" }}>{s[1]}</div>
                <div className="mut" style={{ fontSize: 12 }}>{s[3]}</div>
              </div>
            ))}
          </div>
          <div className="card" id="rvChart" style={{ padding: 0, overflow: "hidden", marginTop: 12, cursor: "zoom-in" }} title="Click to zoom" onClick={() => onLightbox(t)}>
            {t.screenshot ? <img className="rvshot" src={t.screenshot} alt="trade screenshot" /> : <div className="genchart"><TradeThumb trade={t} /><span className="genlab">Generated chart — add a screenshot when logging the trade to see it here</span></div>}
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <div className="eyebrow">THIS SETUP</div>
            <div style={{ marginTop: 8 }}>
              {t.setup ? (
                <>
                  <b style={{ fontSize: 17 }}>{t.setup}</b>
                  <p className="mut" style={{ marginTop: 6, lineHeight: 1.6 }}>
                    {ss.n} trades · win rate <b className="pos">{ss.wr.toFixed(0)}%</b> · avg R <b className={ss.avgR >= 0 ? "pos" : "neg"}>{ss.avgR >= 0 ? "+" : ""}{ss.avgR.toFixed(2)}R</b> · net <b className={ss.net >= 0 ? "pos" : "neg"}>{fmt$(ss.net)}</b>
                    <br />Distribution: {sWins}W · {setupTrades.length - sWins}L across every {t.setup} trade in your journal.
                  </p>
                </>
              ) : (
                <>
                  <b style={{ fontSize: 17 }}>No strategy on this trade</b>
                  <p className="mut" style={{ marginTop: 6 }}>Assign one to see its win rate, average R and distribution here.</p>
                </>
              )}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 12 }}>
              <span className="mut">Change setup</span>
              <Select style={{ width: "auto" }} value={setupSel} onChange={e => setSetupSel(e.target.value)}>
                <option value="">No setup</option>
                {SETUPS.map(s => <option key={s}>{s}</option>)}
              </Select>
            </div>
          </div>
        </div>

        <div className="card rvdetails">
          <div className="rowb"><span className="eyebrow">TRADE DETAILS</span><button className="linkbtn" onClick={() => onEdit(t)}><Pencil data-icon="inline-start" /> Edit</button></div>
          <div className="pgrid" style={{ gridTemplateColumns: "1fr 1.08fr" }}>
            <div><div className="lab">INSTRUMENT</div><div className="v">{t.instrument}</div></div>
            <div><div className="lab">DIRECTION</div><div className="v">{t.direction} · {t.lots}</div></div>
            <div><div className="lab">ENTRY</div><div className="v">{fmtP(t.entry, INST[t.instrument].d)}</div></div>
            <div><div className="lab">EXIT</div><div className="v">{fmtP(t.exit, INST[t.instrument].d)}</div></div>
            <div><div className="lab">ENTERED</div><div className="v">{time12(t.open)}</div></div>
            <div><div className="lab">EXITED</div><div className="v">{hasDur ? time12(t.close) : "—"}</div></div>
            <div><div className="lab">DURATION</div><div className="v">{hasDur ? fmtDur(durMs) : "—"}</div></div>
            <div><div className="lab">STRATEGY</div><div className="v strategyVal">{t.setup || "—"}</div></div>
          </div>
          {!hasDur && <p className="mut" style={{ fontSize: 12, marginTop: 8 }}>Exit time isn't stored on trades yet, so exited and duration stay blank rather than guessed.</p>}
          <div className="eyebrow" style={{ marginTop: 18 }}>EXECUTION RATING</div>
          <div className="rateRow">
            {[1, 2, 3, 4, 5].map(n => <button key={n} className={`rateBtn ${rating === n ? "on" : ""}`} onClick={() => setRating(n)}>{n}</button>)}
          </div>
          <div className="eyebrow" style={{ marginTop: 18 }}>MISTAKE TAGS</div>
          <div className="tagWrap">
            {RTAGS.map(g => (
              <button key={g} className={`tagChip ${tags.has(g) ? "on" : ""}`} onClick={() => { const n = new Set(tags); n.has(g) ? n.delete(g) : n.add(g); setTags(n); }}>{g}</button>
            ))}
          </div>
          <div className="eyebrow" style={{ marginTop: 18 }}>NOTES</div>
          <Textarea rows="4" placeholder="What happened, and what would you do differently?" style={{ marginTop: 8 }} value={notes} onChange={e => setNotes(e.target.value)} />
          <div className="eyebrow" style={{ marginTop: 18 }}>EDGE SCORE IMPACT</div>
          <div style={{ fontSize: 30, fontWeight: 700, marginTop: 6 }}>{es}</div>
          <p className="mut" style={{ marginTop: 4, lineHeight: 1.5 }}>{impact}</p>
          {comp.map(c => (
            <div className="edgebar" style={{ gridTemplateColumns: "95px 1fr 28px" }} key={c[0]}>
              <span>{c[0]}</span>
              <AnimatedBar pct={c[1]} />
              <b className="mono" style={{ textAlign: "right" }}>{c[1]}</b>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
